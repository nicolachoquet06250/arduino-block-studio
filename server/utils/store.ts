// Couche données SaaS : MySQL Alwaysdata via Drizzle quand DATABASE_URL est
// posé, magasin mémoire de démonstration en AUTH_DEV_MODE uniquement, sinon
// erreur 503 visible (jamais de fausse donnée en production).
import { randomUUID } from 'node:crypto'
import { and, desc, eq, isNull, lt, or } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import { dbBoolean, sameId, SAAS_PLANS } from '#shared/saas/plans'
import * as t from '../db/schema'
import { dbConfigured, saasUnavailable, type SaasConfig } from './saasConfig'
import { generateClassSessionCode } from './classSessions'
import { LEGAL_PAGES, legalImageIdsInMarkdown, legalPageDefault, type LegalSlug } from '#shared/saas/legalPages'

export type Row = Record<string, any>
const now = () => new Date()
const iso = (v: any) => v instanceof Date ? v.toISOString() : v
const clean = (r: Row | undefined | null): Row | null =>
  r ? Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'stripeCustomerDraft').map(([k, v]) => [k, iso(v)])) : null
const cleanAll = (rows: Row[]) => rows.map(r => clean(r)!)

// ---------------- Magasin mémoire (dev uniquement) ----------------
class MemoryStore {
  seq = 100
  users: Row[] = []; plans: Row[] = []; projects: Row[] = []; versions: Row[] = []
  subscriptions: Row[] = []; invoices: Row[] = []; promos: Row[] = []; flags: Row[] = []
  classes: Row[] = []; members: Row[] = []; admins: Row[] = []; audit: Row[] = []
  classSessions: Row[] = []; classParticipants: Row[] = []
  legalPages: Row[] = []; legalImages: Row[] = []; legalVersions: Row[] = []; legalAcceptances: Row[] = []
  settings: Row | null = null
  constructor() {
    this.plans = SAAS_PLANS.map((p, i) => ({ id: i + 1, ...p, stripeProductId: null, stripePriceMonthlyId: null, stripePriceYearlyId: null, isActive: true, createdAt: now(), updatedAt: now() }))
    const marie = this.addUser('dev-marie', 'marie@exemple.fr', 'Marie Dupont')
    const nicolas = this.addUser('dev-nicolas', 'nicolas@exemple.fr', 'Nicolas Choquet')
    this.addUser('dev-support', 'support@exemple.fr', 'Sonia Support')
    this.addUser('dev-finance', 'finance@exemple.fr', 'Farid Finance')
    const readonly = this.addUser('dev-readonly', 'readonly@exemple.fr', 'Rita Readonly')
    this.subscriptions.push({ id: 1, userId: marie.id, planId: 2, status: 'actif', billingPeriod: 'mensuel', currentPeriodStart: now(), currentPeriodEnd: new Date(Date.now() + 30 * 864e5), createdAt: now(), updatedAt: now() })
    this.projects.push(
      { id: 1, ownerUserId: marie.id, name: 'Feu tricolore', description: 'Séquence LED du carrefour', visibility: 'prive', classId: null, classSessionId: null, blocks: [], createdAt: now(), updatedAt: now(), deletedAt: null },
      { id: 2, ownerUserId: marie.id, name: 'Distributeur croquettes', description: 'Pesée + moteur pas à pas', visibility: 'partage_lecture', classId: null, classSessionId: null, blocks: [], createdAt: now(), updatedAt: now(), deletedAt: null },
    )
    this.invoices.push({ id: 1, userId: marie.id, subscriptionId: 1, kind: 'facture', status: 'rapprochee', amountCents: 900, currency: 'EUR', pdfUrl: null, issuedAt: now(), paidAt: now(), createdAt: now(), updatedAt: now() })
    this.promos.push({ id: 1, code: 'BIENVENUE20', percentOff: 20, amountOffCents: null, planId: null, maxRedemptions: 100, timesRedeemed: 3, expiresAt: null, isActive: true, assignedUserId: null, cancelledAt: null, stripePromotionCodeId: 'promo_dev_BIENVENUE20', stripeCouponId: 'coupon_dev_BIENVENUE20', stripeActive: true, stripeSyncedAt: now(), stripeSyncError: null, createdByUserId: nicolas.id, createdAt: now(), updatedAt: now() })
    this.flags.push(
      { id: 1, key: 'classes_beta', description: 'Classes en bêta', enabledGlobally: false, enabledForPlans: 'classe_pro', updatedByUserId: nicolas.id, createdAt: now(), updatedAt: now() },
      { id: 2, key: 'partage_public', description: 'Partage public de projets', enabledGlobally: true, enabledForPlans: null, updatedByUserId: nicolas.id, createdAt: now(), updatedAt: now() },
    )
    this.admins.push({ id: 1, userId: nicolas.id, role: 'proprietaire', isOwner: true, designatedByUserId: null, designatedAt: now(), revokedAt: null, createdAt: now(), updatedAt: now() })
    this.admins.push({ id: 2, userId: readonly.id, role: 'super_admin_readonly', isOwner: false, designatedByUserId: nicolas.id, designatedAt: now(), revokedAt: null, createdAt: now(), updatedAt: now() })
    this.audit.push({ id: 1, actorUserId: nicolas.id, actorRole: 'proprietaire', action: 'admin.designate', targetType: 'user', targetId: String(nicolas.id), detail: { role: 'proprietaire' }, createdAt: now() })
  }
  addUser(sub: string, email: string, name: string): Row {
    const u = { id: Math.max(0, ...this.users.map(x => Number(x.id) || 0)) + 1, cognitoSub: sub, email, displayName: name, billingName: null, billingAddress: null, billingCountry: 'FR', billingVatNumber: null, themePreference: 'systeme', titleSuffix: null, trialConsumedAt: null, trialPlanCode: null, status: 'actif', suspensionReason: null, suspendedAt: null, suspendedUntil: null, createdAt: now(), updatedAt: now(), deletedAt: null }
    this.users.push(u); return u
  }
}
let memory: MemoryStore | null = null
let db: any = null
function getDb(c: SaasConfig): any {
  if (!db) db = drizzle(mysql.createPool(c.databaseUrl), { schema: t, mode: 'default' })
  return db
}
export function storeMode(c: SaasConfig): 'mysql' | 'dev-memory' | 'unconfigured' {
  if (dbConfigured(c)) return 'mysql'
  return c.authDevMode ? 'dev-memory' : 'unconfigured'
}
function mem(c: SaasConfig): MemoryStore | null {
  if (storeMode(c) === 'dev-memory') { memory ??= new MemoryStore(); return memory }
  if (storeMode(c) === 'unconfigured') throw saasUnavailable('Base de données')
  return null
}

// ---------------- Opérations ----------------
// Normalisation des deux côtés : un secret collé avec espace/retour ligne
// ou une casse différente ne doit pas faire perdre le statut propriétaire
// (constat Nicolas 2026-12-17 : détecté en Découverte alors que super admin).
export const normalizeEmail = (email: string) => email.trim().toLowerCase()
export const isOwnerEmail = (c: SaasConfig, email: string) =>
  !!normalizeEmail(c.ownerEmail) && normalizeEmail(email) === normalizeEmail(c.ownerEmail)

// Ligne super_admins du propriétaire : rôle 'proprietaire' OU is_owner vrai,
// jamais révoquée. Le rôle seul suffit : il n'est attribué qu'à la création
// du compte propriétaire (la désignation d'admins refuse ce rôle), et la
// reconnaissance ne dépend ainsi ni du type driver de is_owner (boolean /
// 1 / '1' / Buffer selon la colonne) ni du secret email. Constat prod
// 2026-12-17 : ligne role='proprietaire', is_owner=1, revoked_at NULL, et
// pourtant plan Découverte affiché.
export const isOwnerAdminRow = (row: Row | null | undefined): boolean =>
  !!row && !row.revokedAt && (row.role === 'proprietaire' || dbBoolean(row.isOwner))
const normalizeAdmin = (row: Row | null): Row | null =>
  row ? { ...row, isOwner: isOwnerAdminRow(row) } : null

// Propriétaire (NUXT_SAAS_OWNER_EMAIL) : plan le plus élevé en abonnement
// interne gratuit — aucun Stripe, aucune facture, aucune limite. Idempotent
// à chaque connexion. Un abonnement Stripe réel existant n'est jamais écrasé :
// il reste la source de vérité tant qu'il existe (cas improbable, documenté
// SPEC-73) ; les limites sont de toute façon contournées côté API pour lui.
export async function ensureOwnerPlan(c: SaasConfig, userId: number, email: string, forceOwner = false): Promise<void> {
  if (!forceOwner && !isOwnerEmail(c, email)) return
  const m = mem(c)
  if (m) {
    const top = m.plans.find(x => x.code === 'classe_pro')!
    let sub = m.subscriptions.filter(x => sameId(x.userId, userId)).sort((a, b) => b.id - a.id)[0]
    // Un identifiant Stripe résiduel sur Découverte (webhook mal mappé) ou
    // un abonnement annulé ne bloque pas le plan interne propriétaire ;
    // seul un plan payant Stripe actif est préservé.
    const subPlan = m.plans.find(x => sameId(x.id, sub?.planId))
    if (sub?.stripeSubscriptionId && subPlan?.code !== 'decouverte' && ['actif', 'essai', 'impaye'].includes(sub.status)) return
    if (!sub) { sub = { id: ++m.seq, userId, createdAt: now() }; m.subscriptions.push(sub) }
    Object.assign(sub, { planId: top.id, stripeSubscriptionId: null, status: 'actif', billingPeriod: 'interne', trialEndsAt: null, currentPeriodStart: null, currentPeriodEnd: null, cancelAt: null, canceledAt: null, updatedAt: now() })
    return
  }
  const d = getDb(c)
  await seedPlans(c)
  const top = (await d.select().from(t.plans).where(eq(t.plans.code, 'classe_pro')).limit(1))[0]
  if (!top) return
  const existing = (await d.select().from(t.subscriptions).where(eq(t.subscriptions.userId, userId)).orderBy(desc(t.subscriptions.id)).limit(1))[0]
  if (existing?.stripeSubscriptionId && ['actif', 'essai', 'impaye'].includes(existing.status)) {
    const existingPlan = (await d.select().from(t.plans).where(eq(t.plans.id, existing.planId)).limit(1))[0]
    if (existingPlan?.code !== 'decouverte') return
  }
  const values = { planId: top.id, stripeSubscriptionId: null, status: 'actif', billingPeriod: 'interne', trialEndsAt: null, currentPeriodStart: null, currentPeriodEnd: null, cancelAt: null, canceledAt: null }
  if (existing) await d.update(t.subscriptions).set(values).where(eq(t.subscriptions.id, existing.id))
  else await d.insert(t.subscriptions).values({ userId, ...values })
}

export interface EnsureUserResult { user: Row, created: boolean }

// Journalisation de la création à la volée : identifiant applicatif et plan
// uniquement, jamais email/sub/jeton dans les logs.
function logUserProvisioned(userId: number, isOwner: boolean) {
  console.info(JSON.stringify({
    event: 'saas.user.provisioned',
    userId,
    plan: isOwner ? 'classe_pro' : 'decouverte',
    isOwner,
    source: 'verified-cognito-session',
  }))
}
const isDuplicateOrLockError = (err: any) =>
  ['ER_DUP_ENTRY', 'ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT'].includes(String(err?.code ?? err?.cause?.code ?? ''))
  || [1062, 1213, 1205].includes(Number(err?.errno ?? err?.cause?.errno))

// Provisionnement à la volée (SPEC-74) : appelé UNIQUEMENT après
// authentification Cognito vérifiée côté serveur (verifyIdentity). Aucune
// ligne base pour ce cognito_sub -> création avec email/nom de l'identité
// vérifiée et plan Découverte par défaut ; propriétaire reconnu par email
// (NUXT_SAAS_OWNER_EMAIL normalisé) -> ligne super_admins proprietaire +
// plan interne Classe & Pro (ensureOwnerPlan). Idempotent, connexions
// simultanées comprises : section critique synchrone en mémoire,
// transaction + verrou de ligne + retry sur doublon/verrou en MySQL
// (contraintes uniques cognito_sub/email/super_admins.user_id en filet).
export async function ensureUserWithStatus(c: SaasConfig, sub: string, email: string, name: string): Promise<EnsureUserResult> {
  const cleanSub = String(sub ?? '').trim()
  const cleanEmail = normalizeEmail(String(email ?? ''))
  const cleanName = String(name ?? '').trim().slice(0, 120) || cleanEmail.split('@')[0]!
  if (!cleanSub || !cleanEmail) throw new Error('Identité vérifiée incomplète : sub et email requis pour le provisionnement.')
  const ownerByEmail = isOwnerEmail(c, cleanEmail)
  const m = mem(c)
  if (m) {
    // Section critique synchrone (aucun await avant la fin) : deux
    // connexions simultanées du même compte ne peuvent pas créer de doublon.
    let u = m.users.find(x => x.cognitoSub === cleanSub)
    if (!u && m.users.some(x => normalizeEmail(String(x.email)) === cleanEmail)) {
      console.error(JSON.stringify({ event: 'saas.user.provision_conflict', reason: 'email_already_linked_to_another_identity' }))
      throw new Error('Un profil applicatif existe déjà pour cet email avec une autre identité Cognito : contactez le support.')
    }
    const created = !u
    if (!u) u = m.addUser(cleanSub, cleanEmail, cleanName)
    else {
      if (u.email !== cleanEmail && !m.users.some(x => x.id !== u!.id && normalizeEmail(String(x.email)) === cleanEmail)) {
        u.email = cleanEmail
        u.stripeBillingRevision = randomUUID()
      }
      // Nom affiché éditable au dashboard : jamais écrasé à la connexion,
      // seulement complété s'il est vide.
      if (!String(u.displayName ?? '').trim() && cleanName) u.displayName = cleanName
    }
    if (!m.subscriptions.some(x => sameId(x.userId, u!.id))) {
      const decouverte = m.plans.find(x => x.code === 'decouverte')!
      m.subscriptions.push({ id: ++m.seq, userId: u.id, planId: decouverte.id, status: 'actif', billingPeriod: 'mensuel', stripeSubscriptionId: null, trialEndsAt: null, currentPeriodStart: null, currentPeriodEnd: null, cancelAt: null, canceledAt: null, createdAt: now(), updatedAt: now() })
    }
    if (ownerByEmail && !m.admins.some(a => sameId(a.userId, u!.id) && !a.revokedAt))
      m.admins.push({ id: ++m.seq, userId: u.id, role: 'proprietaire', isOwner: true, designatedByUserId: null, designatedAt: now(), revokedAt: null, createdAt: now(), updatedAt: now() })
    const ownerRow = m.admins.some(a => sameId(a.userId, u!.id) && isOwnerAdminRow(a))
    if (created) logUserProvisioned(u.id, ownerByEmail || ownerRow)
    await ensureOwnerPlan(c, u.id, cleanEmail, ownerRow)
    return { user: clean(u)!, created }
  }
  const d = getDb(c)
  await seedPlansOnce(c)
  let result: { user: Row, created: boolean, ownerRow: boolean } | null = null
  for (let attempt = 0; attempt < 3 && !result; attempt++) {
    try {
      result = await d.transaction(async (tx: any) => {
        let user = (await tx.select().from(t.users).where(eq(t.users.cognitoSub, cleanSub)).limit(1).for('update'))[0]
        const created = !user
        if (!user) {
          await tx.insert(t.users).values({ cognitoSub: cleanSub, email: cleanEmail, displayName: cleanName })
          user = (await tx.select().from(t.users).where(eq(t.users.cognitoSub, cleanSub)).limit(1).for('update'))[0]
        } else {
          const emailTaken = (await tx.select().from(t.users).where(eq(t.users.email, cleanEmail)).limit(1))[0]
          const patch: Row = {}
          if ((!emailTaken || sameId(emailTaken.id, user.id)) && user.email !== cleanEmail) patch.email = cleanEmail
          if (!String(user.displayName ?? '').trim() && cleanName) patch.displayName = cleanName
          if (patch.email || patch.displayName) patch.stripeBillingRevision = randomUUID()
          if (Object.keys(patch).length) {
            await tx.update(t.users).set(patch).where(eq(t.users.id, user.id))
            user = { ...user, ...patch }
          }
        }
        const subs = await tx.select().from(t.subscriptions).where(eq(t.subscriptions.userId, user.id)).limit(1)
        if (!subs[0]) {
          const decouverte = (await tx.select().from(t.plans).where(eq(t.plans.code, 'decouverte')).limit(1))[0]
          if (decouverte) await tx.insert(t.subscriptions).values({ userId: user.id, planId: decouverte.id, status: 'actif' })
        }
        let admin = (await tx.select().from(t.superAdmins).where(eq(t.superAdmins.userId, user.id)).limit(1))[0]
        if (ownerByEmail && !admin) {
          await tx.insert(t.superAdmins).values({ userId: user.id, role: 'proprietaire', isOwner: true })
          admin = (await tx.select().from(t.superAdmins).where(eq(t.superAdmins.userId, user.id)).limit(1))[0]
        }
        return { user, created, ownerRow: isOwnerAdminRow(admin) }
      })
    } catch (err) {
      // Course de première connexion : l'autre transaction a créé la ligne
      // (doublon cognito_sub/email) ou verrou croisé -> on relit, sans doublon.
      if (isDuplicateOrLockError(err) && attempt < 2) continue
      if (isDuplicateOrLockError(err)) {
        const byEmail = (await d.select().from(t.users).where(eq(t.users.email, cleanEmail)).limit(1))[0]
        if (byEmail && byEmail.cognitoSub !== cleanSub) {
          console.error(JSON.stringify({ event: 'saas.user.provision_conflict', reason: 'email_already_linked_to_another_identity', userId: byEmail.id }))
          throw new Error('Un profil applicatif existe déjà pour cet email avec une autre identité Cognito : contactez le support.')
        }
      }
      throw err
    }
  }
  const { user, created, ownerRow } = result!
  if (created) logUserProvisioned(user.id, ownerByEmail || ownerRow)
  // Bascule un abonnement Découverte existant en Classe & Pro interne dès
  // la connexion suivante (email propriétaire normalisé OU propriétaire
  // déjà désigné en base) ; un abonnement Stripe réel n'est jamais écrasé
  // (garde dans ensureOwnerPlan).
  if (ownerRow || ownerByEmail) await ensureOwnerPlan(c, user.id, cleanEmail, ownerRow)
  const fresh = (await d.select().from(t.users).where(eq(t.users.id, user.id)).limit(1))[0] ?? user
  return { user: clean(fresh as Row)!, created }
}
export async function ensureUser(c: SaasConfig, sub: string, email: string, name: string): Promise<Row> {
  return (await ensureUserWithStatus(c, sub, email, name)).user
}
// Amorçage des plans une seule fois par processus sur le chemin chaud
// session/connexion (les autres appelants gardent seedPlans systématique).
let plansSeeded: Promise<void> | null = null
function seedPlansOnce(c: SaasConfig): Promise<void> {
  plansSeeded ??= seedPlans(c).catch((err) => { plansSeeded = null; throw err })
  return plansSeeded
}
export async function seedPlans(c: SaasConfig) {
  if (mem(c)) return
  const d = getDb(c)
  for (const p of SAAS_PLANS)
    await d.insert(t.plans).values({ code: p.code, name: p.name, priceMonthlyCents: p.priceMonthlyCents, priceYearlyCents: p.priceYearlyCents, maxCloudProjects: p.maxCloudProjects, maxHistoryVersions: p.maxHistoryVersions, sharingEnabled: p.sharingEnabled, classesEnabled: p.classesEnabled, prioritySupport: p.prioritySupport })
      .onDuplicateKeyUpdate({ set: { name: p.name } })
}
export async function listPlans(c: SaasConfig): Promise<Row[]> {
  const m = mem(c); if (m) return cleanAll(m.plans)
  await seedPlans(c)
  return cleanAll(await getDb(c).select().from(t.plans) as Row[])
}
export async function updatePlan(c: SaasConfig, id: number, patch: Row) {
  const m = mem(c)
  if (m) { const p = m.plans.find(x => x.id === id); if (p) Object.assign(p, patch, { updatedAt: now() }); return clean(p) }
  await getDb(c).update(t.plans).set(patch).where(eq(t.plans.id, id))
  return clean((await getDb(c).select().from(t.plans).where(eq(t.plans.id, id)).limit(1))[0] as Row)
}
export async function getSubscription(c: SaasConfig, userId: number): Promise<Row | null> {
  const m = mem(c)
  const row = m
    ? m.subscriptions.filter(s => s.userId === userId).sort((a, b) => b.id - a.id)[0]
    : (await getDb(c).select().from(t.subscriptions).where(eq(t.subscriptions.userId, userId)).orderBy(desc(t.subscriptions.id)).limit(1))[0]
  const sub = clean(row)
  // Appliquer la date confirmée même si le webhook de fin tarde à arriver.
  if (sub?.cancelAt && Date.parse(sub.cancelAt) <= Date.now()) sub.status = 'annule'
  if (sub?.status === 'annule') {
    const free = (await listPlans(c)).find(p => p.code === 'decouverte')
    if (free) sub.planId = free.id
  }
  return sub
}
export async function listProjects(c: SaasConfig, ownerId: number): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll(m.projects.filter(p => p.ownerUserId === ownerId && !p.deletedAt)
    .map((p): Row => ({ ...p, className: m.classes.find(cl => sameId(cl.id, p.classId))?.name ?? null })))
  const rows = await getDb(c).select({ project: t.projects, className: t.classes.name })
    .from(t.projects).leftJoin(t.classes, eq(t.projects.classId, t.classes.id))
    .where(and(eq(t.projects.ownerUserId, ownerId), isNull(t.projects.deletedAt)))
  return cleanAll(rows.map((r: any) => ({ ...r.project, className: r.className ?? null })) as Row[])
}
export async function getProject(c: SaasConfig, ownerId: number, id: number): Promise<Row | null> {
  const m = mem(c)
  if (m) return clean(m.projects.find(p => p.id === id && p.ownerUserId === ownerId && !p.deletedAt))
  return clean((await getDb(c).select().from(t.projects).where(and(eq(t.projects.id, id), eq(t.projects.ownerUserId, ownerId), isNull(t.projects.deletedAt))).limit(1))[0] as Row)
}
export async function listAllProjects(c: SaasConfig): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll(m.projects.filter(p => !p.deletedAt))
  return cleanAll(await getDb(c).select().from(t.projects).where(isNull(t.projects.deletedAt)) as Row[])
}
export async function createProject(c: SaasConfig, ownerId: number, name: string, description?: string, blocks: unknown = [],
  scope: { classId?: number | null, classSessionId?: number | null } = {}): Promise<Row> {
  const m = mem(c)
  if (m) { const p = { id: ++m.seq, ownerUserId: ownerId, name, description: description ?? null, visibility: 'prive', classId: scope.classId ?? null, classSessionId: scope.classSessionId ?? null, blocks, createdAt: now(), updatedAt: now(), deletedAt: null }; m.projects.push(p); return clean({ ...p, className: m.classes.find(cl => sameId(cl.id, p.classId))?.name ?? null })! }
  const d = getDb(c)
  const [res] = await d.insert(t.projects).values({ ownerUserId: ownerId, name, description: description ?? null, classId: scope.classId ?? null, classSessionId: scope.classSessionId ?? null, blocks: blocks as any }) as any
  return clean((await d.select().from(t.projects).where(eq(t.projects.id, res.insertId)).limit(1))[0] as Row)!
}
export async function updateProject(c: SaasConfig, ownerId: number, id: number, patch: Row): Promise<Row | null> {
  const m = mem(c)
  if (m) { const p = m.projects.find(x => x.id === id && x.ownerUserId === ownerId && !x.deletedAt); if (!p) return null; Object.assign(p, patch, { updatedAt: now() }); return clean(p) }
  const d = getDb(c)
  await d.update(t.projects).set(patch).where(and(eq(t.projects.id, id), eq(t.projects.ownerUserId, ownerId), isNull(t.projects.deletedAt)))
  return clean((await d.select().from(t.projects).where(and(eq(t.projects.id, id), eq(t.projects.ownerUserId, ownerId))).limit(1))[0] as Row)
}
export async function deleteProject(c: SaasConfig, ownerId: number, id: number): Promise<boolean> {
  return !!(await updateProject(c, ownerId, id, { deletedAt: now() }))
}
export async function updateUser(c: SaasConfig, id: number, patch: Row): Promise<Row | null> {
  const m = mem(c)
  if (m) { const u = m.users.find(x => x.id === id); if (!u) return null; Object.assign(u, patch, { updatedAt: now() }); return clean(u) }
  const d = getDb(c)
  await d.update(t.users).set(patch).where(eq(t.users.id, id))
  return clean((await d.select().from(t.users).where(eq(t.users.id, id)).limit(1))[0] as Row)
}
export async function listInvoices(c: SaasConfig, userId?: number): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll(m.invoices.filter(i => userId === undefined || i.userId === userId))
  const q = getDb(c).select().from(t.invoices)
  return cleanAll((userId === undefined ? await q : await q.where(eq(t.invoices.userId, userId))) as Row[])
}
export async function listUsers(c: SaasConfig): Promise<Row[]> {
  const m = mem(c); if (m) return cleanAll(m.users)
  return cleanAll(await getDb(c).select().from(t.users) as Row[])
}
export async function listSubscriptions(c: SaasConfig): Promise<Row[]> {
  const m = mem(c); if (m) return cleanAll(m.subscriptions)
  return cleanAll(await getDb(c).select().from(t.subscriptions) as Row[])
}
export async function listPromos(c: SaasConfig): Promise<Row[]> {
  const m = mem(c); if (m) return cleanAll(m.promos)
  return cleanAll(await getDb(c).select().from(t.promoCodes) as Row[])
}
export async function createPromo(c: SaasConfig, by: number, data: Row): Promise<Row> {
  const m = mem(c)
  if (m) { const p = { id: ++m.seq, timesRedeemed: 0, isActive: true, createdByUserId: by, createdAt: now(), updatedAt: now(), ...data }; m.promos.push(p); return clean(p)! }
  const d = getDb(c); const [res] = await d.insert(t.promoCodes).values({ ...data, createdByUserId: by } as any) as any
  return clean((await d.select().from(t.promoCodes).where(eq(t.promoCodes.id, res.insertId)).limit(1))[0] as Row)!
}
// Le compteur Stripe est cumulatif. Un événement rejoué ou retardé ne peut pas le diminuer.
export async function recordPromoUsage(c: SaasConfig, id: string, count: number, active: boolean) {
  const m = mem(c)
  const patch = { timesRedeemed: count, stripeSyncedAt: now(), ...(!active && { stripeActive: false }) }
  if (m) {
    const row = m.promos.find(p => p.stripePromotionCodeId === id)
    if (row && row.timesRedeemed < count) Object.assign(row, patch, { updatedAt: now() })
    return
  }
  await getDb(c).update(t.promoCodes).set(patch).where(and(
    eq(t.promoCodes.stripePromotionCodeId, id), lt(t.promoCodes.timesRedeemed, count),
  ))
}
export async function updatePromo(c: SaasConfig, id: number, patch: Row) {
  const m = mem(c)
  if (m) { const p = m.promos.find(x => x.id === id); if (p) Object.assign(p, patch, { updatedAt: now() }); return clean(p) }
  const d = getDb(c); await d.update(t.promoCodes).set(patch).where(eq(t.promoCodes.id, id))
  return clean((await d.select().from(t.promoCodes).where(eq(t.promoCodes.id, id)).limit(1))[0] as Row)
}
export async function getPromoById(c: SaasConfig, id: number): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.promos.find(x => sameId(x.id, id)))
  return clean((await getDb(c).select().from(t.promoCodes).where(eq(t.promoCodes.id, id)).limit(1))[0] as Row)
}
export async function getPromoByCode(c: SaasConfig, code: string): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.promos.find(x => String(x.code).toUpperCase() === code.toUpperCase()))
  return clean((await getDb(c).select().from(t.promoCodes).where(eq(t.promoCodes.code, code.toUpperCase())).limit(1))[0] as Row)
}
export async function getFlag(c: SaasConfig, key: string): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.flags.find(x => x.key === key))
  return clean((await getDb(c).select().from(t.featureFlags).where(eq(t.featureFlags.key, key)).limit(1))[0] as Row)
}
export async function deleteFlag(c: SaasConfig, key: string): Promise<boolean> {
  const m = mem(c)
  if (m) { const i = m.flags.findIndex(x => x.key === key); if (i < 0) return false; m.flags.splice(i, 1); return true }
  if (!await getFlag(c, key)) return false
  await getDb(c).delete(t.featureFlags).where(eq(t.featureFlags.key, key))
  return true
}
export async function listFlags(c: SaasConfig): Promise<Row[]> {
  const m = mem(c); if (m) return cleanAll(m.flags)
  return cleanAll(await getDb(c).select().from(t.featureFlags) as Row[])
}
export async function upsertFlag(c: SaasConfig, by: number, key: string, data: Row): Promise<Row> {
  const m = mem(c)
  if (m) { let f = m.flags.find(x => x.key === key); if (!f) { f = { id: ++m.seq, key, createdAt: now() }; m.flags.push(f) } Object.assign(f, data, { updatedByUserId: by, updatedAt: now() }); return clean(f)! }
  const d = getDb(c)
  await d.insert(t.featureFlags).values({ key, description: data.description ?? '', enabledGlobally: !!data.enabledGlobally, enabledForPlans: data.enabledForPlans ?? null, updatedByUserId: by })
    .onDuplicateKeyUpdate({ set: { description: data.description ?? '', enabledGlobally: !!data.enabledGlobally, enabledForPlans: data.enabledForPlans ?? null, updatedByUserId: by } })
  return clean((await d.select().from(t.featureFlags).where(eq(t.featureFlags.key, key)).limit(1))[0] as Row)!
}
export async function listClasses(c: SaasConfig, ownerId: number): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll(m.classes.filter(x => x.ownerUserId === ownerId && !x.deletedAt))
  return cleanAll(await getDb(c).select().from(t.classes).where(and(eq(t.classes.ownerUserId, ownerId), isNull(t.classes.deletedAt))) as Row[])
}
export async function getClassForOwner(c: SaasConfig, ownerId: number, classId: number): Promise<Row | null> {
  const m = mem(c)
  if (m) return clean(m.classes.find(x => sameId(x.id, classId) && sameId(x.ownerUserId, ownerId) && !x.deletedAt))
  return clean((await getDb(c).select().from(t.classes)
    .where(and(eq(t.classes.id, classId), eq(t.classes.ownerUserId, ownerId), isNull(t.classes.deletedAt))).limit(1))[0] as Row)
}
export async function createClass(c: SaasConfig, ownerId: number, name: string): Promise<Row> {
  // Code historique permanent : généré cryptographiquement lui aussi,
  // mais il ne sert plus à rejoindre (sessions temporaires, SPEC-81).
  const joinCode = generateClassSessionCode()
  const m = mem(c)
  if (m) { const cl = { id: ++m.seq, ownerUserId: ownerId, name, joinCode, createdAt: now(), updatedAt: now(), deletedAt: null }; m.classes.push(cl); return clean(cl)! }
  const d = getDb(c); const [res] = await d.insert(t.classes).values({ ownerUserId: ownerId, name, joinCode }) as any
  return clean((await d.select().from(t.classes).where(eq(t.classes.id, res.insertId)).limit(1))[0] as Row)!
}
export async function updateClassForOwner(c: SaasConfig, ownerId: number, classId: number, patch: Row): Promise<Row | null> {
  if (!await getClassForOwner(c, ownerId, classId)) return null
  const m = mem(c)
  if (m) { const cl = m.classes.find(x => sameId(x.id, classId))!; Object.assign(cl, patch, { updatedAt: now() }); return clean(cl) }
  await getDb(c).update(t.classes).set(patch).where(eq(t.classes.id, classId))
  return getClassForOwner(c, ownerId, classId)
}

// ---------------- Sessions de classe (SPEC-81 / ADR-0037) ----------------
// Le code en clair ne transite jamais par la base : seule son
// empreinte SHA-256 est stockée (voir utils/classSessions.ts).
const publicSession = (row: Row | null): Row | null => {
  if (!row) return null
  const { codeHash: _hidden, ...rest } = row
  return rest
}
export async function listClassSessions(c: SaasConfig, classId: number): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll(m.classSessions.filter(x => sameId(x.classId, classId)).sort((a, b) => b.id - a.id)).map(r => publicSession(r)!)
  const rows = await getDb(c).select().from(t.classSessions).where(eq(t.classSessions.classId, classId)).orderBy(desc(t.classSessions.id))
  return cleanAll(rows as Row[]).map(r => publicSession(r)!)
}
export async function createClassSession(c: SaasConfig, classId: number, createdByUserId: number,
  codeHash: string, codeLast4: string, expiresAt: Date): Promise<Row> {
  const m = mem(c)
  if (m) {
    for (const x of m.classSessions.filter(x => sameId(x.classId, classId) && x.status === 'active'))
      Object.assign(x, { status: 'inactive', deactivatedAt: now(), updatedAt: now() })
    const row = { id: ++m.seq, classId, createdByUserId, codeHash, codeLast4, status: 'active', expiresAt, activatedAt: now(), deactivatedAt: null, createdAt: now(), updatedAt: now() }
    m.classSessions.push(row); return publicSession(clean(row))!
  }
  const d = getDb(c)
  await d.update(t.classSessions).set({ status: 'inactive', deactivatedAt: now() })
    .where(and(eq(t.classSessions.classId, classId), eq(t.classSessions.status, 'active')))
  const [res] = await d.insert(t.classSessions)
    .values({ classId, createdByUserId, codeHash, codeLast4, status: 'active', expiresAt, activatedAt: now() }) as any
  return publicSession(clean((await d.select().from(t.classSessions).where(eq(t.classSessions.id, res.insertId)).limit(1))[0] as Row))!
}
export async function updateClassSession(c: SaasConfig, sessionId: number, patch: Row): Promise<Row | null> {
  const m = mem(c)
  if (m) { const row = m.classSessions.find(x => sameId(x.id, sessionId)); if (!row) return null; Object.assign(row, patch, { updatedAt: now() }); return publicSession(clean(row)) }
  const d = getDb(c)
  await d.update(t.classSessions).set(patch).where(eq(t.classSessions.id, sessionId))
  return publicSession(clean((await d.select().from(t.classSessions).where(eq(t.classSessions.id, sessionId)).limit(1))[0] as Row))
}
export async function getClassSessionById(c: SaasConfig, sessionId: number): Promise<Row | null> {
  const m = mem(c)
  if (m) return publicSession(clean(m.classSessions.find(x => sameId(x.id, sessionId))))
  return publicSession(clean((await getDb(c).select().from(t.classSessions).where(eq(t.classSessions.id, sessionId)).limit(1))[0] as Row))
}
/** Recherche par empreinte : renvoie aussi la classe et son enseignant. */
export async function getClassSessionByCodeHash(c: SaasConfig, codeHash: string): Promise<Row | null> {
  const m = mem(c)
  if (m) {
    const session = m.classSessions.find(x => x.codeHash === codeHash)
    if (!session) return null
    const cl = m.classes.find(x => sameId(x.id, session.classId) && !x.deletedAt)
    if (!cl) return null
    return clean({ ...publicSession(session), className: cl.name, classOwnerUserId: cl.ownerUserId })
  }
  const rows = await getDb(c).select({ session: t.classSessions, className: t.classes.name, classOwnerUserId: t.classes.ownerUserId })
    .from(t.classSessions).innerJoin(t.classes, eq(t.classSessions.classId, t.classes.id))
    .where(and(eq(t.classSessions.codeHash, codeHash), isNull(t.classes.deletedAt))).limit(1)
  if (!rows[0]) return null
  return clean({ ...publicSession(rows[0].session as Row), className: rows[0].className, classOwnerUserId: rows[0].classOwnerUserId })
}
export async function listSessionParticipants(c: SaasConfig, sessionId: number): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll(m.classParticipants.filter(x => sameId(x.sessionId, sessionId))
    .map((x): Row => ({ ...x, displayName: m.users.find(u => sameId(u.id, x.userId))?.displayName ?? 'Élève',
      projectCount: m.projects.filter(p => sameId(p.classSessionId, sessionId) && sameId(p.ownerUserId, x.userId) && !p.deletedAt).length }))
    .sort((a, b) => String(a.joinedAt).localeCompare(String(b.joinedAt))))
  const d = getDb(c)
  const rows = await d.select({ participant: t.classSessionParticipants, displayName: t.users.displayName })
    .from(t.classSessionParticipants).innerJoin(t.users, eq(t.classSessionParticipants.userId, t.users.id))
    .where(eq(t.classSessionParticipants.sessionId, sessionId))
  const projects = await d.select().from(t.projects)
    .where(and(eq(t.projects.classSessionId, sessionId), isNull(t.projects.deletedAt)))
  return cleanAll(rows.map((r: any) => ({ ...r.participant, displayName: r.displayName,
    projectCount: projects.filter((p: any) => sameId(p.ownerUserId, r.participant.userId)).length })) as Row[])
}
export async function joinClassSession(c: SaasConfig, sessionId: number, classId: number, userId: number): Promise<Row> {
  const m = mem(c)
  if (m) {
    for (const x of m.classParticipants.filter(x => sameId(x.userId, userId) && !x.leftAt && !sameId(x.sessionId, sessionId)))
      Object.assign(x, { leftAt: now(), updatedAt: now() })
    let row = m.classParticipants.find(x => sameId(x.sessionId, sessionId) && sameId(x.userId, userId))
    if (!row) { row = { id: ++m.seq, sessionId, classId, userId, joinedAt: now(), leftAt: null, createdAt: now(), updatedAt: now() }; m.classParticipants.push(row) }
    else Object.assign(row, { leftAt: null, joinedAt: now(), updatedAt: now() })
    let member = m.members.find(x => sameId(x.classId, classId) && sameId(x.userId, userId))
    if (!member) { member = { id: ++m.seq, classId, userId, role: 'eleve', status: 'actif', joinedAt: now(), createdAt: now(), updatedAt: now() }; m.members.push(member) }
    else Object.assign(member, { status: 'actif', joinedAt: now(), updatedAt: now() })
    return clean(row)!
  }
  const d = getDb(c)
  await d.update(t.classSessionParticipants).set({ leftAt: now() })
    .where(and(eq(t.classSessionParticipants.userId, userId), isNull(t.classSessionParticipants.leftAt)))
  await d.insert(t.classSessionParticipants).values({ sessionId, classId, userId, joinedAt: now(), leftAt: null })
    .onDuplicateKeyUpdate({ set: { leftAt: null, joinedAt: now() } })
  await d.insert(t.classMembers).values({ classId, userId, role: 'eleve', status: 'actif', joinedAt: now() })
    .onDuplicateKeyUpdate({ set: { status: 'actif', joinedAt: now() } })
  return clean((await d.select().from(t.classSessionParticipants)
    .where(and(eq(t.classSessionParticipants.sessionId, sessionId), eq(t.classSessionParticipants.userId, userId))).limit(1))[0] as Row)!
}
export async function leaveClassSession(c: SaasConfig, userId: number): Promise<Row | null> {
  const current = await getCurrentParticipation(c, userId)
  if (!current) return null
  const m = mem(c)
  if (m) { const row = m.classParticipants.find(x => sameId(x.id, current.id)); if (row) Object.assign(row, { leftAt: now(), updatedAt: now() }); return clean(row) }
  await getDb(c).update(t.classSessionParticipants).set({ leftAt: now() }).where(eq(t.classSessionParticipants.id, current.id))
  return current
}
/** Participation courante (non quittée), même si la session est
 * désactivée/expirée : l'élève doit voir l'état et pouvoir fermer. */
export async function getParticipationContext(c: SaasConfig, userId: number): Promise<Row | null> {
  const m = mem(c)
  if (m) {
    const row = m.classParticipants.filter(x => sameId(x.userId, userId) && !x.leftAt).sort((a, b) => b.id - a.id)[0]
    if (!row) return null
    const session = m.classSessions.find(x => sameId(x.id, row.sessionId))
    const cl = m.classes.find(x => sameId(x.id, row.classId))
    if (!session || !cl || cl.deletedAt) return null
    return clean({ ...row, className: cl.name, classOwnerUserId: cl.ownerUserId,
      teacherDisplayName: m.users.find(u => sameId(u.id, cl.ownerUserId))?.displayName ?? '',
      sessionStatus: session.status, expiresAt: session.expiresAt, codeLast4: session.codeLast4,
      creatorId: session.createdByUserId })
  }
  const d = getDb(c)
  const rows = await d.select({ participant: t.classSessionParticipants, session: t.classSessions, className: t.classes.name, classOwnerUserId: t.classes.ownerUserId, teacherDisplayName: t.users.displayName })
    .from(t.classSessionParticipants)
    .innerJoin(t.classSessions, eq(t.classSessionParticipants.sessionId, t.classSessions.id))
    .innerJoin(t.classes, eq(t.classSessionParticipants.classId, t.classes.id))
    .innerJoin(t.users, eq(t.classes.ownerUserId, t.users.id))
    .where(and(eq(t.classSessionParticipants.userId, userId), isNull(t.classSessionParticipants.leftAt), isNull(t.classes.deletedAt)))
    .orderBy(desc(t.classSessionParticipants.id)).limit(1)
  if (!rows[0]) return null
  const r = rows[0]
  return clean({ ...r.participant, className: r.className, classOwnerUserId: r.classOwnerUserId,
    teacherDisplayName: r.teacherDisplayName, sessionStatus: r.session.status,
    expiresAt: r.session.expiresAt, codeLast4: r.session.codeLast4, creatorId: r.session.createdByUserId })
}

export async function getCurrentParticipation(c: SaasConfig, userId: number): Promise<Row | null> {
  const participation = await getParticipationContext(c, userId)
  if (!participation) return null
  return { ...participation, projectCount: await countSessionProjects(c, participation.sessionId, userId) }
}
export async function countSessionProjects(c: SaasConfig, sessionId: number, userId: number): Promise<number> {
  const m = mem(c)
  if (m) return m.projects.filter(p => sameId(p.classSessionId, sessionId) && sameId(p.ownerUserId, userId) && !p.deletedAt).length
  const rows = await getDb(c).select().from(t.projects)
    .where(and(eq(t.projects.classSessionId, sessionId), eq(t.projects.ownerUserId, userId), isNull(t.projects.deletedAt)))
  return rows.length
}
/** Projets de toutes les classes de l'enseignant, auteur nommé. */
export async function listTeacherClassProjects(c: SaasConfig, teacherId: number): Promise<Row[]> {
  const m = mem(c)
  if (m) {
    const classIds = new Set(m.classes.filter(cl => sameId(cl.ownerUserId, teacherId) && !cl.deletedAt).map(cl => Number(cl.id)))
    return cleanAll(m.projects.filter(p => p.classId !== null && p.classId !== undefined && classIds.has(Number(p.classId)) && !p.deletedAt)
      .map((p): Row => ({ ...p, className: m.classes.find(cl => sameId(cl.id, p.classId))?.name ?? '',
        authorDisplayName: m.users.find(u => sameId(u.id, p.ownerUserId))?.displayName ?? 'Élève' }))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))))
  }
  const rows = await getDb(c).select({ project: t.projects, className: t.classes.name, authorDisplayName: t.users.displayName })
    .from(t.projects)
    .innerJoin(t.classes, eq(t.projects.classId, t.classes.id))
    .innerJoin(t.users, eq(t.projects.ownerUserId, t.users.id))
    .where(and(eq(t.classes.ownerUserId, teacherId), isNull(t.classes.deletedAt), isNull(t.projects.deletedAt)))
    .orderBy(desc(t.projects.updatedAt))
  return cleanAll(rows.map((r: any) => ({ ...r.project, className: r.className, authorDisplayName: r.authorDisplayName })) as Row[])
}
export async function getTeacherClassProject(c: SaasConfig, teacherId: number, projectId: number): Promise<Row | null> {
  const rows = await listTeacherClassProjects(c, teacherId)
  return rows.find(p => sameId(p.id, projectId)) ?? null
}
export async function listAdmins(c: SaasConfig): Promise<Row[]> {
  const m = mem(c); if (m) return cleanAll(m.admins.filter(a => !a.revokedAt)).map(a => normalizeAdmin(a)!)
  return cleanAll(await getDb(c).select().from(t.superAdmins).where(isNull(t.superAdmins.revokedAt)) as Row[]).map(a => normalizeAdmin(a)!)
}
export async function getAdmin(c: SaasConfig, userId: number): Promise<Row | null> {
  const m = mem(c)
  if (m) return normalizeAdmin(clean(m.admins.find(a => sameId(a.userId, userId) && !a.revokedAt)))
  return normalizeAdmin(clean((await getDb(c).select().from(t.superAdmins).where(and(eq(t.superAdmins.userId, userId), isNull(t.superAdmins.revokedAt))).limit(1))[0] as Row))
}
export async function designateAdmin(c: SaasConfig, by: number, userId: number, role: string): Promise<Row> {
  const m = mem(c)
  if (m) {
    let a = m.admins.find(x => x.userId === userId && !x.revokedAt)
    if (isOwnerAdminRow(a)) return normalizeAdmin(clean(a))!
    if (!a) { a = { id: ++m.seq, userId, designatedByUserId: by, designatedAt: now(), revokedAt: null, createdAt: now() }; m.admins.push(a) }
    Object.assign(a, { role, isOwner: false, updatedAt: now() }); return clean(a)!
  }
  const d = getDb(c)
  const existing = await getAdmin(c, userId)
  if (existing && isOwnerAdminRow(existing)) return existing
  if (existing) await d.update(t.superAdmins).set({ role }).where(eq(t.superAdmins.id, existing.id))
  else await d.insert(t.superAdmins).values({ userId, role, designatedByUserId: by })
  return (await getAdmin(c, userId))!
}
export async function revokeAdmin(c: SaasConfig, userId: number): Promise<boolean> {
  const target = await getAdmin(c, userId)
  if (!target || isOwnerAdminRow(target)) return false
  const m = mem(c)
  if (m) { const a = m.admins.find(x => x.userId === userId && !x.revokedAt); if (a) a.revokedAt = now(); return !!a }
  await getDb(c).update(t.superAdmins).set({ revokedAt: now() }).where(eq(t.superAdmins.id, target.id))
  return true
}
export async function audit(c: SaasConfig, actorId: number, actorRole: string, action: string, targetType?: string, targetId?: string, detail?: Row) {
  const m = mem(c)
  if (m) { m.audit.push({ id: ++m.seq, actorUserId: actorId, actorRole, action, targetType: targetType ?? null, targetId: targetId ?? null, detail: detail ?? null, createdAt: now() }); return }
  await getDb(c).insert(t.auditLog).values({ actorUserId: actorId, actorRole, action, targetType: targetType ?? null, targetId: targetId ?? null, detail: detail ?? null })
}
export async function listAudit(c: SaasConfig, limit = 100): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll([...m.audit].sort((a, b) => b.id - a.id).slice(0, limit))
  return cleanAll(await getDb(c).select().from(t.auditLog).orderBy(desc(t.auditLog.id)).limit(limit) as Row[])
}
export async function overview(c: SaasConfig) {
  const [users, subs, plans, invoices, projects] = await Promise.all([
    listUsers(c), listSubscriptions(c), listPlans(c), listInvoices(c), (async () => {
      const m = mem(c); return m ? m.projects.filter(p => !p.deletedAt) : await getDb(c).select().from(t.projects).where(isNull(t.projects.deletedAt))
    })(),
  ])
  const planCode = (id: number) => plans.find(p => sameId(p.id, id))?.code ?? 'decouverte'
  const active = subs.filter(s => ['actif', 'essai'].includes(s.status) && s.billingPeriod !== 'interne')
  const mrrCents = active.reduce((sum, s) => {
    const p = plans.find(x => sameId(x.id, s.planId))
    return sum + (p ? (s.billingPeriod === 'annuel' ? Math.round(p.priceYearlyCents / 12) : p.priceMonthlyCents) : 0)
  }, 0)
  return {
    users: users.length, projects: projects.length, subscriptions: active.length,
    trials: subs.filter(s => s.status === 'essai').length,
    unpaid: subs.filter(s => s.status === 'impaye').length,
    mrrCents, invoices: invoices.length,
    revenueCents: invoices.filter(i => i.kind === 'facture' && ['rapprochee', 'payee'].includes(i.status)).reduce((a, i) => a + i.amountCents, 0)
      - invoices.filter(i => i.kind === 'avoir' && ['rapprochee', 'payee'].includes(i.status)).reduce((a, i) => a + i.amountCents, 0),
    pendingAbby: invoices.filter(i => ['en_attente', 'a_reprendre'].includes(i.status) && !i.abbyInvoiceId).length,
    byPlan: Object.fromEntries(plans.map(p => [p.code, active.filter(s => planCode(s.planId) === p.code).length])),
  }
}

// ---------------- Lot 3 : facturation Stripe/Abby ----------------
export async function getUserById(c: SaasConfig, id: number): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.users.find(u => u.id === id))
  return clean((await getDb(c).select().from(t.users).where(eq(t.users.id, id)).limit(1))[0] as Row)
}
// Figer les paramètres avant le premier POST. Deux processus concurrents relisent
// la même valeur, sans maintenir une transaction ouverte pendant l’appel Stripe.
export async function reserveStripeCustomer(c: SaasConfig, id: number, draft: string) {
  const simulated = 'cus_dev_' + id
  const m = mem(c)
  let row: Row | undefined
  if (m) {
    row = m.users.find(u => u.id === id)
    if (row && (!row.stripeCustomerId || row.stripeCustomerId === simulated))
      row.stripeCustomerDraft ??= draft
  } else {
    const db = getDb(c)
    await db.update(t.users).set({ stripeCustomerDraft: draft }).where(and(
      eq(t.users.id, id), isNull(t.users.stripeCustomerDraft),
      or(isNull(t.users.stripeCustomerId), eq(t.users.stripeCustomerId, simulated)),
    ))
    row = (await db.select({ stripeCustomerId: t.users.stripeCustomerId, stripeCustomerDraft: t.users.stripeCustomerDraft })
      .from(t.users).where(eq(t.users.id, id)).limit(1))[0]
  }
  if (row?.stripeCustomerId && row.stripeCustomerId !== simulated)
    return { customerId: String(row.stripeCustomerId) }
  if (!row?.stripeCustomerDraft) throw new Error('Création du client Stripe non initialisée')
  return { payload: JSON.parse(row.stripeCustomerDraft) as Row }
}

// Une requête concurrente peut avoir lié le compte pendant l’appel Stripe.
export async function linkStripeCustomer(c: SaasConfig, id: number, customerId: string): Promise<string> {
  const simulated = 'cus_dev_' + id
  const patch = customerId === simulated ? { stripeCustomerId: customerId }
    : { stripeCustomerId: customerId, stripeCustomerDraft: null }
  const m = mem(c)
  if (m) {
    const user = m.users.find(u => u.id === id)
    if (user && (!user.stripeCustomerId || user.stripeCustomerId === simulated))
      await updateUser(c, id, patch)
  } else {
    await getDb(c).update(t.users).set(patch).where(and(
      eq(t.users.id, id), or(isNull(t.users.stripeCustomerId), eq(t.users.stripeCustomerId, simulated)),
    ))
  }
  const linked = (await getUserById(c, id))?.stripeCustomerId
  if (!linked) throw new Error('Client Stripe non enregistré')
  return linked
}
export async function getUserByStripeCustomer(c: SaasConfig, customerId: string): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.users.find(u => u.stripeCustomerId === customerId))
  return clean((await getDb(c).select().from(t.users).where(eq(t.users.stripeCustomerId, customerId)).limit(1))[0] as Row)
}
export async function upsertSubscription(c: SaasConfig, userId: number, planId: number, data: Row): Promise<Row> {
  const m = mem(c)
  if (m) {
    let s = data.stripeSubscriptionId ? m.subscriptions.find(x => x.stripeSubscriptionId === data.stripeSubscriptionId) : undefined
    s ??= m.subscriptions.filter(x => x.userId === userId).sort((a, b) => b.id - a.id)[0]
    if (!s) { s = { id: ++m.seq, userId, createdAt: now() }; m.subscriptions.push(s) }
    Object.assign(s, { planId, ...data, updatedAt: now() }); return clean(s)!
  }
  const d = getDb(c)
  const existing = data.stripeSubscriptionId
    ? (await d.select().from(t.subscriptions).where(eq(t.subscriptions.stripeSubscriptionId, data.stripeSubscriptionId)).limit(1))[0]
    : (await d.select().from(t.subscriptions).where(eq(t.subscriptions.userId, userId)).orderBy(desc(t.subscriptions.id)).limit(1))[0]
  if (existing) await d.update(t.subscriptions).set({ planId, ...data }).where(eq(t.subscriptions.id, existing.id))
  else await d.insert(t.subscriptions).values({ userId, planId, ...data })
  return (await getSubscription(c, userId))!
}
export async function getInvoiceByStripeId(c: SaasConfig, stripeInvoiceId: string): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.invoices.find(i => i.stripeInvoiceId === stripeInvoiceId))
  return clean((await getDb(c).select().from(t.invoices).where(eq(t.invoices.stripeInvoiceId, stripeInvoiceId)).limit(1))[0] as Row)
}
export async function getInvoiceByRefundId(c: SaasConfig, stripeRefundId: string): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.invoices.find(i => i.stripeRefundId === stripeRefundId))
  return clean((await getDb(c).select().from(t.invoices).where(eq(t.invoices.stripeRefundId, stripeRefundId)).limit(1))[0] as Row)
}
export async function getInvoiceById(c: SaasConfig, id: number): Promise<Row | null> {
  const m = mem(c); if (m) return clean(m.invoices.find(i => i.id === id))
  return clean((await getDb(c).select().from(t.invoices).where(eq(t.invoices.id, id)).limit(1))[0] as Row)
}
// Verrou lié à la connexion MySQL, libéré à sa fermeture même si le serveur
// s'arrête pendant l'émission. Relire la facture sous verrou avant tout appel Abby.
export async function withAbbyInvoiceLock<T>(c: SaasConfig, id: number, run: () => Promise<T>): Promise<T> {
  if (mem(c)) return run()
  const connection = await mysql.createConnection(c.databaseUrl)
  try {
    const [rows] = await connection.query<mysql.RowDataPacket[]>(
      "SELECT GET_LOCK(CONCAT('abs:abby:', LEFT(SHA2(DATABASE(), 256), 16), ':', ?), 1) AS acquired", [id],
    )
    // Stripe doit réessayer si l'autre processus n'a pas terminé.
    if (rows[0]?.acquired !== 1) throw createError({ statusCode: 503, statusMessage: 'Émission Abby en cours, réessayez ultérieurement.' })
    return await run()
  } finally {
    await connection.end()
  }
}

export async function createInvoice(c: SaasConfig, data: Row): Promise<Row> {
  const m = mem(c)
  if (m && data.stripeInvoiceId && m.invoices.some(i => i.stripeInvoiceId === data.stripeInvoiceId))
    throw Object.assign(new Error('Facture Stripe existante'), { code: 'ER_DUP_ENTRY' })
  if (m) { const i = { id: ++m.seq, kind: 'facture', status: 'en_attente', currency: 'EUR', abbyAttempts: 0, createdAt: now(), updatedAt: now(), ...data }; m.invoices.push(i); return clean(i)! }
  const d = getDb(c); const [res] = await d.insert(t.invoices).values(data as any) as any
  return (await getInvoiceById(c, res.insertId))!
}
export async function updateInvoice(c: SaasConfig, id: number, patch: Row): Promise<Row | null> {
  const m = mem(c)
  if (m) { const i = m.invoices.find(x => x.id === id); if (!i) return null; Object.assign(i, patch, { updatedAt: now() }); return clean(i) }
  const d = getDb(c); await d.update(t.invoices).set(patch).where(eq(t.invoices.id, id))
  return getInvoiceById(c, id)
}
export async function listPendingAbbyInvoices(c: SaasConfig): Promise<Row[]> {
  const all = await listInvoices(c)
  return all.filter(i => ['en_attente', 'a_reprendre'].includes(i.status) && !i.abbyInvoiceId)
}

// ---------------- Réglages plateforme (ADR-0031) ----------------
// Jours d'essai paramétrés par le propriétaire : null tant que rien n'a
// été enregistré (repli NUXT_STRIPE_TRIAL_DAYS côté pricing.ts).
export async function getStoredTrialDays(c: SaasConfig): Promise<number | null> {
  const m = mem(c)
  if (m) return m.settings?.trialDays ?? null
  const row = (await getDb(c).select().from(t.platformSettings).where(eq(t.platformSettings.id, 1)).limit(1))[0]
  return row?.trialDays ?? null
}
export async function setStoredTrialDays(c: SaasConfig, byUserId: number, trialDays: number): Promise<Row> {
  const m = mem(c)
  if (m) {
    m.settings = { id: 1, trialDays, updatedByUserId: byUserId, createdAt: m.settings?.createdAt ?? now(), updatedAt: now() }
    return clean(m.settings)!
  }
  const d = getDb(c)
  await d.insert(t.platformSettings).values({ id: 1, trialDays, updatedByUserId: byUserId })
    .onDuplicateKeyUpdate({ set: { trialDays, updatedByUserId: byUserId } })
  return clean((await d.select().from(t.platformSettings).where(eq(t.platformSettings.id, 1)).limit(1))[0] as Row)!
}

// Essai unique : marque la consommation de façon idempotente (la première
// activation fait foi, les webhooks répétés ne déplacent jamais la date).
export async function markTrialConsumed(c: SaasConfig, userId: number, planCode: string, at = now()): Promise<void> {
  const m = mem(c)
  if (m) {
    const u = m.users.find(x => sameId(x.id, userId))
    if (u && !u.trialConsumedAt) Object.assign(u, { trialConsumedAt: at, trialPlanCode: planCode, updatedAt: now() })
    return
  }
  const d = getDb(c)
  await d.update(t.users).set({ trialConsumedAt: at, trialPlanCode: planCode })
    .where(and(eq(t.users.id, userId), isNull(t.users.trialConsumedAt)))
}

// ---------------- Pages légales éditables (SPEC-84) ----------------
// Amorçage idempotent : première lecture, les trois pages sont créées avec
// le contenu actuel (brouillons SPEC-80) en brouillon ET en publié.
export async function ensureLegalPages(c: SaasConfig): Promise<Row[]> {
  const m = mem(c)
  if (m) {
    for (const def of LEGAL_PAGES) {
      if (!m.legalPages.some(x => x.slug === def.slug))
        m.legalPages.push({ id: ++m.seq, slug: def.slug, title: def.title, subtitle: def.subtitle,
          draftTitle: def.title, draftSubtitle: def.subtitle,
          draftMarkdown: def.markdown, publishedMarkdown: def.markdown,
          version: 1, publishedAt: now(), updatedByUserId: null, createdAt: now(), updatedAt: now() })
    }
    for (const page of m.legalPages) {
      if (!m.legalVersions.some(v => v.slug === page.slug && Number(v.version) === Number(page.version)))
        m.legalVersions.push({ id: ++m.seq, slug: page.slug, version: page.version, title: page.title,
          subtitle: page.subtitle, markdown: page.publishedMarkdown,
          publishedAt: page.publishedAt ?? now(), publishedByUserId: page.updatedByUserId ?? null, createdAt: now() })
    }
    return cleanAll(m.legalPages)
  }
  const d = getDb(c)
  for (const def of LEGAL_PAGES) {
    await d.insert(t.legalPages).values({ slug: def.slug, title: def.title, subtitle: def.subtitle,
      draftTitle: def.title, draftSubtitle: def.subtitle,
      draftMarkdown: def.markdown, publishedMarkdown: def.markdown,
      version: 1, publishedAt: now() })
      .onDuplicateKeyUpdate({ set: { slug: def.slug } })
  }
  const rows = await d.select().from(t.legalPages)
  for (const page of rows) {
    await d.insert(t.legalPageVersions).values({ slug: page.slug, version: page.version,
      title: page.title, subtitle: page.subtitle, markdown: page.publishedMarkdown,
      publishedAt: page.publishedAt ?? now(), publishedByUserId: page.updatedByUserId ?? null })
      .onDuplicateKeyUpdate({ set: { slug: page.slug } })
  }
  return cleanAll(rows)
}
export async function getLegalPage(c: SaasConfig, slug: LegalSlug): Promise<Row | null> {
  const rows = await ensureLegalPages(c)
  return rows.find(r => r.slug === slug) ?? null
}
// Version publique : jamais le brouillon. Base non configurée (avant
// déploiement de la migration) : contenu par défaut, page jamais cassée.
export async function getPublishedLegalPage(c: SaasConfig, slug: LegalSlug): Promise<Row> {
  const def = legalPageDefault(slug)!
  if (storeMode(c) === 'unconfigured')
    return { slug, title: def.title, subtitle: def.subtitle, markdown: def.markdown, version: 0, publishedAt: null, source: 'defaut' }
  const row = await getLegalPage(c, slug)
  if (!row) return { slug, title: def.title, subtitle: def.subtitle, markdown: def.markdown, version: 0, publishedAt: null, source: 'defaut' }
  return { slug, title: row.title, subtitle: row.subtitle, markdown: row.publishedMarkdown,
    version: row.version, publishedAt: row.publishedAt, source: 'base' }
}
export async function saveLegalDraft(c: SaasConfig, slug: LegalSlug, byUserId: number,
  draft: { title: string, subtitle: string, markdown: string }): Promise<Row> {
  await ensureLegalPages(c)
  const patch = { draftTitle: draft.title.trim(), draftSubtitle: draft.subtitle.trim(),
    draftMarkdown: draft.markdown, updatedByUserId: byUserId, updatedAt: now() }
  const m = mem(c)
  if (m) { const row = m.legalPages.find(x => x.slug === slug)!; Object.assign(row, patch); return clean(row)! }
  const d = getDb(c)
  await d.update(t.legalPages).set(patch).where(eq(t.legalPages.slug, slug))
  return clean((await d.select().from(t.legalPages).where(eq(t.legalPages.slug, slug)).limit(1))[0] as Row)!
}
export async function publishLegalPage(c: SaasConfig, slug: LegalSlug, byUserId: number): Promise<Row> {
  const current = await getLegalPage(c, slug)
  if (!current) throw new Error('Page légale introuvable.')
  const patch = { title: current.draftTitle, subtitle: current.draftSubtitle,
    publishedMarkdown: current.draftMarkdown, version: Number(current.version) + 1,
    publishedAt: now(), updatedByUserId: byUserId, updatedAt: now() }
  const m = mem(c)
  if (m) {
    const row = m.legalPages.find(x => x.slug === slug)!; Object.assign(row, patch)
    if (!m.legalVersions.some(v => v.slug === slug && Number(v.version) === patch.version))
      m.legalVersions.push({ id: ++m.seq, slug, version: patch.version, title: patch.title,
        subtitle: patch.subtitle, markdown: patch.publishedMarkdown, publishedAt: patch.publishedAt,
        publishedByUserId: byUserId, createdAt: now() })
    return clean(row)!
  }
  const d = getDb(c)
  await d.update(t.legalPages).set(patch).where(eq(t.legalPages.slug, slug))
  await d.insert(t.legalPageVersions).values({ slug, version: patch.version, title: patch.title,
    subtitle: patch.subtitle, markdown: patch.publishedMarkdown, publishedAt: patch.publishedAt,
    publishedByUserId: byUserId })
    .onDuplicateKeyUpdate({ set: { slug } }) // immuable : jamais écrasée
  return clean((await d.select().from(t.legalPages).where(eq(t.legalPages.slug, slug)).limit(1))[0] as Row)!
}
export async function listLegalVersions(c: SaasConfig, slug: LegalSlug): Promise<Row[]> {
  await ensureLegalPages(c)
  const m = mem(c)
  const meta = (v: Row): Row => ({ slug: v.slug, version: v.version, title: v.title, subtitle: v.subtitle,
    chars: String(v.markdown ?? '').length, publishedAt: iso(v.publishedAt), publishedByUserId: v.publishedByUserId ?? null })
  if (m) return m.legalVersions.filter(v => v.slug === slug)
    .sort((a, b) => Number(b.version) - Number(a.version)).map(meta)
  const rows = await getDb(c).select().from(t.legalPageVersions)
    .where(eq(t.legalPageVersions.slug, slug)).orderBy(desc(t.legalPageVersions.version))
  return rows.map((v: Row) => meta(v))
}
export async function getLegalVersion(c: SaasConfig, slug: LegalSlug, version: number): Promise<Row | null> {
  await ensureLegalPages(c)
  const m = mem(c)
  if (m) return clean(m.legalVersions.find(v => v.slug === slug && Number(v.version) === version) ?? null)
  const row = (await getDb(c).select().from(t.legalPageVersions)
    .where(and(eq(t.legalPageVersions.slug, slug), eq(t.legalPageVersions.version, version))).limit(1))[0]
  return clean(row ?? null)
}
// Restauration : recharge une ancienne version en BROUILLON uniquement,
// jamais de republication silencieuse ni d'écrasement de l'historique.
export async function restoreLegalVersionToDraft(c: SaasConfig, slug: LegalSlug, version: number, byUserId: number): Promise<Row | null> {
  const historic = await getLegalVersion(c, slug, version)
  if (!historic) return null
  return saveLegalDraft(c, slug, byUserId,
    { title: historic.title, subtitle: historic.subtitle, markdown: historic.markdown })
}
export async function recordLegalAcceptance(c: SaasConfig, input: {
  userId: number, legalVersion: number, planCode: string, billingPeriod: string, checkoutSessionId: string | null,
}): Promise<Row> {
  const row = { userId: input.userId, slug: 'cgv', legalVersion: input.legalVersion,
    planCode: input.planCode, billingPeriod: input.billingPeriod,
    checkoutSessionId: input.checkoutSessionId, acceptedAt: now(), createdAt: now() }
  const m = mem(c)
  if (m) { const saved = { id: ++m.seq, ...row }; m.legalAcceptances.push(saved); return clean(saved)! }
  const d = getDb(c)
  const inserted: any = await d.insert(t.legalAcceptances).values(row)
  const id = Number(inserted?.[0]?.insertId ?? inserted?.insertId)
  return clean((await d.select().from(t.legalAcceptances).where(eq(t.legalAcceptances.id, id)).limit(1))[0] as Row)!
}
export async function listLegalAcceptances(c: SaasConfig, limit = 200): Promise<Row[]> {
  const m = mem(c)
  if (m) return cleanAll([...m.legalAcceptances].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, limit)
    .map(a => ({ ...a, email: m.users.find(u => sameId(u.id, a.userId))?.email ?? null })))
  const rows = await getDb(c).select({ acceptance: t.legalAcceptances, email: t.users.email })
    .from(t.legalAcceptances).innerJoin(t.users, eq(t.legalAcceptances.userId, t.users.id))
    .orderBy(desc(t.legalAcceptances.id)).limit(limit)
  return rows.map((r: Row) => clean({ ...r.acceptance, email: r.email })!)
}
const legalImageMeta = (r: Row): Row => ({ id: r.id, filename: r.filename, mimeType: r.mimeType,
  sizeBytes: r.sizeBytes, altText: r.altText ?? '', url: `/api/legal-images/${r.id}`, createdAt: iso(r.createdAt) })
export async function listLegalImages(c: SaasConfig): Promise<Row[]> {
  const m = mem(c)
  if (m) return m.legalImages.map(legalImageMeta).sort((a, b) => Number(b.id) - Number(a.id))
  const rows = await getDb(c).select({ id: t.legalPageImages.id, filename: t.legalPageImages.filename,
    mimeType: t.legalPageImages.mimeType, sizeBytes: t.legalPageImages.sizeBytes,
    altText: t.legalPageImages.altText, createdAt: t.legalPageImages.createdAt })
    .from(t.legalPageImages).orderBy(desc(t.legalPageImages.id))
  return rows.map((r: Row) => legalImageMeta(r))
}
export async function createLegalImage(c: SaasConfig, byUserId: number,
  input: { filename: string, mimeType: string, altText: string, data: Buffer }): Promise<Row> {
  const m = mem(c)
  if (m) {
    const row = { id: ++m.seq, filename: input.filename, mimeType: input.mimeType,
      sizeBytes: input.data.length, altText: input.altText, data: input.data,
      uploadedByUserId: byUserId, createdAt: now() }
    m.legalImages.push(row); return legalImageMeta(row)
  }
  const d = getDb(c)
  const inserted: any = await d.insert(t.legalPageImages).values({ filename: input.filename,
    mimeType: input.mimeType, sizeBytes: input.data.length, altText: input.altText,
    data: input.data, uploadedByUserId: byUserId })
  const id = Number(inserted?.[0]?.insertId ?? inserted?.insertId)
  const row = (await d.select().from(t.legalPageImages).where(eq(t.legalPageImages.id, id)).limit(1))[0]
  return legalImageMeta(row)
}
export async function getLegalImage(c: SaasConfig, id: number): Promise<Row | null> {
  const m = mem(c)
  if (m) return m.legalImages.find(x => sameId(x.id, id)) ?? null
  const row = (await getDb(c).select().from(t.legalPageImages).where(eq(t.legalPageImages.id, id)).limit(1))[0]
  if (!row) return null
  return { ...row, data: Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data ?? []) }
}
export async function deleteLegalImage(c: SaasConfig, id: number): Promise<boolean> {
  const m = mem(c)
  if (m) { const i = m.legalImages.findIndex(x => sameId(x.id, id)); if (i < 0) return false; m.legalImages.splice(i, 1); return true }
  const res: any = await getDb(c).delete(t.legalPageImages).where(eq(t.legalPageImages.id, id))
  return Number(res?.[0]?.affectedRows ?? res?.affectedRows ?? 0) > 0
}
// Une image n'est publique que si une page publiée la référence.
export async function legalImageIsPublished(c: SaasConfig, id: number): Promise<boolean> {
  if (storeMode(c) === 'unconfigured') return false
  const rows = await ensureLegalPages(c)
  return rows.some(r => legalImageIdsInMarkdown(String(r.publishedMarkdown ?? '')).includes(id))
}
export async function legalImageUsage(c: SaasConfig, id: number): Promise<{ published: string[], draft: string[] }> {
  const rows = await ensureLegalPages(c)
  return {
    published: rows.filter(r => legalImageIdsInMarkdown(String(r.publishedMarkdown ?? '')).includes(id)).map(r => r.slug),
    draft: rows.filter(r => legalImageIdsInMarkdown(String(r.draftMarkdown ?? '')).includes(id)).map(r => r.slug),
  }
}

// Une réponse tardive de Stripe ne doit jamais acquitter un profil plus récent.
export async function finishBillingSync(c: SaasConfig, id: number, revision: string, fields: string[]) {
  const patch = { stripeBillingRevision: null, stripeAddressManaged: fields.includes('line1'), stripeAddressFields: fields.join(',') || null }
  const m = mem(c)
  if (m) {
    const user = m.users.find(u => u.id === id && u.stripeBillingRevision === revision)
    if (user) Object.assign(user, patch)
    return
  }
  await getDb(c).update(t.users).set(patch)
    .where(and(eq(t.users.id, id), eq(t.users.stripeBillingRevision, revision)))
}
