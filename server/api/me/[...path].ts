// Dashboard client (SPEC-75) : uniquement les données de l'utilisateur du
// jeton, filtrées côté serveur. Aucun identifiant d'autrui ne renvoie de donnée.
import { planByCode } from '#shared/saas/plans'
import { saasConfig } from '../../utils/saasConfig'
import { requireSession } from '../../utils/session'
import { createClass, createProject, deleteProject, getSubscription, listClasses, listInvoices, listPlans, listProjects, updateProject, updateUser } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const c = saasConfig(event)
  const ctx = await requireSession(event)
  const path = (getRouterParam(event, 'path') ?? '').replace(/\/$/, '')
  const method = getMethod(event)
  const body = method === 'GET' ? {} : await readBody(event).catch(() => ({})) ?? {}
  const plans = await listPlans(c)
  const sub = await getSubscription(c, ctx.user.id)
  const planRow = plans.find(p => p.id === sub?.planId)
  const plan = planByCode(planRow?.code)

  if (path === 'overview' && method === 'GET') {
    const projects = await listProjects(c, ctx.user.id)
    return { user: ctx.user, plan: { ...plan, ...planRow }, subscription: sub, projects: projects.slice(0, 5), projectCount: projects.length, totpEnabled: ctx.identity.totpEnabled }
  }
  if (path === 'projects' && method === 'GET') return { projects: await listProjects(c, ctx.user.id), plan }
  if (path === 'projects' && method === 'POST') {
    const projects = await listProjects(c, ctx.user.id)
    const max = planRow?.maxCloudProjects ?? plan.maxCloudProjects
    if (max !== null && max !== undefined && projects.length >= max)
      throw createError({ statusCode: 403, statusMessage: `Limite du plan ${plan.name} atteinte (${max} projets cloud) : passez à Maker pour continuer.` })
    const name = String(body.name ?? '').trim()
    if (!name) throw createError({ statusCode: 400, statusMessage: 'Nom de projet requis.' })
    return { project: await createProject(c, ctx.user.id, name, String(body.description ?? '')) }
  }
  const projectMatch = path.match(/^projects\/(\d+)$/)
  if (projectMatch && method === 'PATCH') {
    const patch: Record<string, any> = {}
    if (body.name) patch.name = String(body.name)
    if (body.description !== undefined) patch.description = String(body.description)
    if (body.visibility) patch.visibility = String(body.visibility)
    if (body.blocks !== undefined) patch.blocks = body.blocks
    const project = await updateProject(c, ctx.user.id, Number(projectMatch[1]), patch)
    if (!project) throw createError({ statusCode: 404, statusMessage: 'Projet introuvable.' })
    return { project }
  }
  if (projectMatch && method === 'DELETE') {
    if (!await deleteProject(c, ctx.user.id, Number(projectMatch[1])))
      throw createError({ statusCode: 404, statusMessage: 'Projet introuvable.' })
    return { deleted: true }
  }
  if (path === 'profile' && method === 'GET') return { user: ctx.user }
  if (path === 'profile' && method === 'PATCH') {
    const patch: Record<string, any> = {}
    for (const key of ['displayName', 'billingName', 'billingAddress', 'billingVatNumber', 'themePreference'])
      if (body[key] !== undefined) patch[key] = String(body[key])
    return { user: await updateUser(c, ctx.user.id, patch) }
  }
  if (path === 'subscription' && method === 'GET') return { plan: { ...plan, ...planRow }, subscription: sub, plans }
  if (path === 'invoices' && method === 'GET') return { invoices: await listInvoices(c, ctx.user.id) }
  if (path === 'classes' && method === 'GET') {
    if (!plan.classesEnabled) throw createError({ statusCode: 403, statusMessage: 'Ma classe est réservée au plan Classe & Pro.' })
    return { classes: await listClasses(c, ctx.user.id) }
  }
  if (path === 'classes' && method === 'POST') {
    if (!plan.classesEnabled) throw createError({ statusCode: 403, statusMessage: 'Ma classe est réservée au plan Classe & Pro.' })
    return { class: await createClass(c, ctx.user.id, String(body.name ?? 'Nouvelle classe')) }
  }
  if (path === 'export' && method === 'GET') {
    return { exportedAt: new Date().toISOString(), user: ctx.user, projects: await listProjects(c, ctx.user.id), subscription: sub, invoices: await listInvoices(c, ctx.user.id) }
  }
  throw createError({ statusCode: 404, statusMessage: 'Route dashboard inconnue.' })
})
