<script setup lang="ts">
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
import ui from '~/assets/css/dashboard.module.css'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { planAllowsClasses } from '#shared/saas/plans'
import { authPathWithRedirect } from '#shared/saas/authRedirect'
import { dashboardTabKeyFromLegacyOnglet, dashboardTabKeyFromSlug, dashboardTabLabel, dashboardTabPath } from '#shared/saas/dashboardTabs'
import { interfaceThemeFor, normalizeThemePreference, THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from '#shared/saas/themePreference'
import { BILLING_FIELDS, profileFormValues } from '#shared/saas/profile'
import { brandFooterTitle, brandHeaderLine, normalizeTitleSuffix, planAllowsTitleSuffix, validateTitleSuffix, TITLE_SUFFIX_MAX_LENGTH } from '#shared/saas/titleSuffix'
const route = useRoute()
// Chaque onglet est une page distincte (SPEC-89, demande Nicolas
// 2026-12-19) : /dashboard/vue-ensemble, /dashboard/projets,
// /dashboard/classe, /dashboard/projets-classe, /dashboard/profil,
// /dashboard/abonnement, /dashboard/factures, /dashboard/securite,
// /dashboard/preferences, /dashboard/aide. Rafraîchir retombe donc
// sur le même onglet, et avant/arrière traverse les onglets visités.
// Les anciennes URL « /dashboard?onglet=… » sont migrées en replace
// vers la page canonique (voir canonicalizeDashboardUrl).
const tab = ref<string>(
  dashboardTabKeyFromSlug(route.params.onglet)
  ?? dashboardTabKeyFromLegacyOnglet(route.query.onglet)
  ?? 'overview',
)
useSeoMeta({ title: () => `${dashboardTabLabel(tab.value)} — Mon espace — ArduinoBlock Studio` })
const preselectedPlan = ref(String(route.query.plan ?? ''))
const session = ref<any>(null); const overview = ref<any>(null); const projects = ref<any[]>([])
const brandSuffix = useBrandTitleSuffix(session)
const invoices = ref<any[]>([]); const subInfo = ref<any>(null); const classes = ref<any[]>([])
const classSession = ref<any>(null); const classSessionError = ref('')
const generatedCodes = ref<Record<number, string>>({})
const classProjectGroups = ref<any[]>([]); const consultation = ref<any>(null)
const error = ref(''); const info = ref('')
const newProject = ref(''); const newClass = ref(''); const period = ref<'mensuel' | 'annuel'>(route.query.periode === 'annuel' ? 'annuel' : 'mensuel')
const profile = ref<any>({})
const totp = ref<any>(null); const totpCode = ref('')
const acceptTerms = ref(false)
const cgvVersion = ref<number | null>(null)
const promoCode = ref(''); const promoInfo = ref(''); const promoError = ref('')
// Modale d'import .ino / .hex (demande Nicolas 2026-12-18) : le bouton
// ouvre la modale, il ne renvoie plus vers l'éditeur. Droits depuis la
// session serveur (Maker / Classe & Pro / propriétaire uniquement).
const importOpen = ref(false)
const canImportSketch = computed(() => session.value?.editor?.importSketch
  ?? (session.value?.isOwner || ['maker', 'classe_pro'].includes(session.value?.plan?.code)))
// Suffixe du titre (SPEC-91) : Classe & Pro / propriétaire uniquement,
// champ dans les Préférences (personnalisation de l'apparence, à côté
// du thème). Le serveur revérifie le droit à l'enregistrement.
const canTitleSuffix = computed(() =>
  planAllowsTitleSuffix(session.value?.plan?.code ?? subInfo.value?.plan?.code, !!(session.value?.isOwner ?? subInfo.value?.isOwner)))
const titleSuffixPreview = computed(() => normalizeTitleSuffix(profile.value.titleSuffix))
async function onSketchImported(result: { name: string, blockCount: number, warnings: string[], scope?: string }) {
  importOpen.value = false
  error.value = ''
  info.value = `Projet « ${result.name} » importé (${result.blockCount} blocs reconstitués)${result.scope === 'classe' ? ' dans la classe de la session active' : ''} : retrouvez-le dans « Mes projets ».${result.warnings.length ? ` Avertissements : ${result.warnings.join(' ; ')}` : ''}`
  await load()
  await goTab('projects')
}
const isCheckout = computed(() => tab.value === 'subscription' && !subInfo.value?.isOwner
  && !!subInfo.value?.plans.some((plan: { code: string }) => plan.code === preselectedPlan.value))
const nextBillingDate = computed(() => {
  const sub = subInfo.value?.subscription
  if (!hasActivePaidSub.value || sub.cancelAt || sub.status === 'impaye') return null
  return sub.status === 'essai' ? sub.trialEndsAt : sub.currentPeriodEnd
})
type ValidatedPromo = { code: string, percentOff: number | null, amountOffCents: number | null, scope: string }
const validatedPromo = ref<ValidatedPromo | null>(null)
function clearPromo() {
  validatedPromo.value = null
  promoInfo.value = ''
  promoError.value = ''
}
watch(promoCode, clearPromo)
async function validatePromo() {
  clearPromo()
  const code = promoCode.value
  try {
    const result = await $fetch<{ promo: ValidatedPromo }>('/api/me/billing/promo/validate', { method: 'POST', body: { code } })
    if (code !== promoCode.value) return
    validatedPromo.value = result.promo
    promoInfo.value = `Code ${result.promo.code} valide · ${result.promo.percentOff ? `−${result.promo.percentOff} %` : `−${euros(result.promo.amountOffCents ?? 0)}`}${result.promo.scope === 'assigne' ? ' (assigné à votre compte)' : ''}. Il sera appliqué au paiement.`
  } catch (e: any) {
    if (code === promoCode.value) promoError.value = e?.data?.statusMessage ?? 'Code promo invalide.'
  }
}
// Changement de plan sur abonnement en cours (ADR-0036) : confirmation
// explicite avec prorata annoncé avant l'appel serveur (estimation
// calculée côté serveur quand elle est honnête, sinon mention Stripe).
const pendingChange = ref<any>(null)
watch([tab, preselectedPlan, period, cgvVersion], () => {
  pendingChange.value = null
  acceptTerms.value = false
})
// « Ma classe » masqué hors Classe & Pro / propriétaire (plan réel chargé).
const visibleGroups = computed(() => groups
  .map(([group, items]) => [group, items.filter(([key]) => !['classes', 'classProjects'].includes(key) || planAllowsClasses(subInfo.value?.plan))] as const)
  .filter(([, items]) => items.length))
// Navigation depuis la recherche paramètres / RAG aide : uniquement
// vers un onglet visible pour ce compte (classe masquée hors
// Classe & Pro), sinon message clair plutôt qu'écran vide.
function navigateTab(target: string) {
  const visible = visibleGroups.value.flatMap(([, items]) => items.map(([key]) => key as string))
  if (visible.includes(target)) { error.value = ''; void goTab(target) }
  else info.value = 'Ce réglage fait partie du plan Classe & Pro : il n’est pas visible sur votre compte actuel.'
}
// Changement d’onglet = navigation vers la page de l’onglet (push,
// donc avant/arrière cohérents). L’onglet affiché suit l’URL via le
// watch ci-dessous, jamais l’inverse.
async function goTab(target: string, replace = false) {
  if (route.path === dashboardTabPath(target) && !route.query.onglet) { tab.value = target; return }
  await navigateTo(dashboardTabPath(target), { replace })
}
watch(() => [route.params.onglet, route.query.onglet, route.query.plan, route.query.periode], () => {
  const key = dashboardTabKeyFromSlug(route.params.onglet)
    ?? dashboardTabKeyFromLegacyOnglet(route.query.onglet)
  if (key) tab.value = key
  preselectedPlan.value = String(route.query.plan ?? '')
  period.value = route.query.periode === 'annuel' ? 'annuel' : 'mensuel'
})
// URL canonique : « /dashboard », slug inconnu et ancien paramètre
// ?onglet= sont remplacés (replace, pas d’entrée d’historique en plus)
// par la page de l’onglet, autres paramètres (plan, periode) et ancre
// préservés.
async function canonicalizeDashboardUrl(): Promise<boolean> {
  const slugKey = dashboardTabKeyFromSlug(route.params.onglet)
  if (slugKey && !route.query.onglet) return false
  const query = { ...route.query }
  delete query.onglet
  const suffix = Object.keys(query).length
    ? `?${new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === 'string').map(x => [k, x] as [string, string]))).toString()}`
    : ''
  await navigateTo(`${dashboardTabPath(tab.value)}${suffix}${route.hash}`, { replace: true })
  return true
}
const groups = [
  ['Mon espace', [['overview', 'Vue d’ensemble'], ['projects', 'Mes projets'], ['classes', 'Ma classe'], ['classProjects', 'Projets par classe']]],
  ['Mon compte', [['profile', 'Mon profil'], ['subscription', 'Mon abonnement'], ['invoices', 'Factures'], ['security', 'Sécurité'], ['preferences', 'Préférences']]],
  ['Aide', [['help', 'Aide / Support']]],
] as const
// Chargement SSR du dashboard (demande Nicolas 2026-12-20 : « Charge
// tous les onglets du dashboard en SSR, je ne dois pas voir les
// onglets se charger après le chargement de la page »). Les données
// de TOUS les onglets sont récupérées côté serveur pendant le rendu
// (useAsyncData + useRequestFetch, qui transmet les cookies de
// session à l'API interne) : le HTML initial contient déjà le
// contenu de l'onglet, l'hydratation ne refait aucun appel et aucun
// « Chargement… » n'est visible. Chaque requête reste filtrée par la
// session de l'utilisateur (requireSession côté API) : aucune donnée
// d'autrui, aucun cache partagé entre utilisateurs (payload propre à
// la réponse). Déconnecté : redirection serveur vers la connexion
// avec retour sur l'onglet demandé. load() ci-dessous ne sert plus
// qu'aux rafraîchissements après une action, côté client.
async function fetchDashboardData(fetchFn: any) {
  const [sessionData, overviewData, projectsData, invoicesData, subData, cgvData] = await Promise.all([
    fetchFn('/api/auth/session'),
    fetchFn('/api/me/overview'),
    fetchFn('/api/me/projects'),
    fetchFn('/api/me/invoices'),
    fetchFn('/api/me/subscription'),
    // Version CGV en vigueur près de la case d'acceptation (SPEC-84).
    fetchFn('/api/legal/cgv').catch(() => null),
  ])
  let classesData: any[] = []
  let classGroupsData: any[] = []
  if (planAllowsClasses(subData.plan)) {
    const [classesResult, groupsResult] = await Promise.all([
      fetchFn('/api/me/classes'),
      fetchFn('/api/me/class-projects'),
    ])
    classesData = classesResult.classes
    classGroupsData = groupsResult.groups
  }
  return {
    session: sessionData, overview: overviewData,
    projects: projectsData.projects, invoices: invoicesData.invoices,
    subInfo: subData, cgvVersion: cgvData?.page?.version ?? null,
    classes: classesData, classProjectGroups: classGroupsData,
  }
}
function applyDashboardData(data: any) {
  session.value = data.session
  overview.value = data.overview
  // Champs profil nullable (nom facturé, adresse, TVA, suffixe du
  // titre) : vide à l'écran si null en base, jamais « null ».
  resetProfileForm()
  projects.value = data.projects
  invoices.value = data.invoices
  subInfo.value = data.subInfo
  classes.value = data.classes
  classProjectGroups.value = data.classProjectGroups
  classSession.value = data.overview.classSession ?? null
  cgvVersion.value = data.cgvVersion
}
function resetProfileForm() {
  const user = overview.value?.user
  if (user) profile.value = { ...profileFormValues(user), themePreference: normalizeThemePreference(user.themePreference) }
}
watch(tab, resetProfileForm)
async function load() {
  try {
    applyDashboardData(await fetchDashboardData($fetch))
    applyThemePreference(profile.value.themePreference)
    if (!planAllowsClasses(subInfo.value.plan) && (tab.value === 'classes' || tab.value === 'classProjects')) {
      info.value = 'Ma classe et Projets par classe sont inclus dans le plan Classe & Pro.'
      await goTab('subscription', true)
    }
  } catch (e: any) {
    if (e?.statusCode === 401 || e?.response?.status === 401) await navigateTo(authPathWithRedirect('/connexion', route.fullPath))
    else error.value = e?.data?.statusMessage ?? 'Espace momentanément indisponible.'
  }
}
// URL canonique puis données, avant le premier rendu (serveur comme
// client) : /dashboard, slug inconnu et ancien ?onglet= redirigent
// vers la page de l'onglet, puis le contenu arrive déjà rempli.
const canonicalRedirect = await canonicalizeDashboardUrl()
// Redirection canonique en cours : ne pas enchaîner sur le chargement
// ni sur la redirection connexion dans la même requête (le routeur
// réécrirait le paramètre redirect sans encodage) ; la requête
// suivante, sur l'URL canonique, charge ou redirige proprement.
if (!canonicalRedirect) {
  const requestFetch = useRequestFetch()
  onUnmounted(() => clearNuxtData('dashboard-initial'))
  const { data: initialDashboard, error: initialError } = await useAsyncData(
    'dashboard-initial',
    () => fetchDashboardData(requestFetch),
    {
      // Hydratation : réutiliser le payload SSR (aucun second appel).
      // Navigation client ultérieure vers le dashboard : recharger,
      // jamais de données périmées d'une visite précédente.
      getCachedData: (key: string, nuxtApp: any, ctx: any) =>
        nuxtApp.isHydrating && ctx.cause === 'initial' ? nuxtApp.payload.data[key] : undefined,
    },
  )
  if (initialDashboard.value) {
    applyDashboardData(initialDashboard.value)
    if (route.query.classe === 'reservee')
      info.value = 'Ma classe et Projets par classe sont inclus dans le plan Classe & Pro.'
    if (!planAllowsClasses(subInfo.value?.plan) && (tab.value === 'classes' || tab.value === 'classProjects'))
      await navigateTo('/dashboard/abonnement?classe=reservee', { replace: true })
  } else if ((initialError.value as any)?.statusCode === 401 || (initialError.value as any)?.response?.status === 401 || (initialError.value as any)?.status === 401) {
    await navigateTo(authPathWithRedirect('/connexion', route.fullPath), { replace: true })
  } else if (initialError.value) {
    error.value = (initialError.value as any)?.data?.statusMessage ?? 'Espace momentanément indisponible.'
  }
}
onMounted(() => {
  if (session.value) applyThemePreference(profile.value.themePreference)
})
const projectBusy = ref(false)
function dismissNewProject() {
  if (route.hash === '#nouveau-projet')
    return navigateTo({ path: route.path, query: route.query }, { replace: true })
}
async function createProject(sourceId?: number) {
  if (projectBusy.value || !newProject.value.trim()) return
  projectBusy.value = true
  error.value = ''; info.value = ''
  try {
    const body: { name: string, description?: string, content?: Record<string, unknown> } = { name: newProject.value.trim() }
    if (sourceId) {
      // Reprendre la dernière version de l'auteur sans réutiliser sa
      // correspondance locale, qui synchroniserait la copie sur l'original.
      const source = await $fetch<{ project: { description?: string }, content: Record<string, unknown> }>(`/api/me/projects/${sourceId}`)
      const { localId, updatedAt, ...content } = source.content
      body.description = source.project.description ?? ''
      body.content = content
    }
    const result = await $fetch<{ scope: string, classSession?: { className: string } }>('/api/me/projects', { method: 'POST', body })
    newProject.value = ''
    info.value = result.scope === 'classe'
      ? `Projet créé dans la classe ${result.classSession?.className ?? ''} : il est visible par votre enseignant dans « Projets par classe ».`
      : sourceId ? 'Copie du projet créée.' : 'Projet créé.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Création impossible.' }
  finally { projectBusy.value = false }
}
async function removeProject(id: number) {
  const project = projects.value.find(p => p.id === id)
  if (projectBusy.value || !project || !window.confirm(`Supprimer le projet cloud « ${project.name} » ?`)) return
  projectBusy.value = true
  error.value = ''; info.value = ''
  try {
    await $fetch(`/api/me/projects/${id}`, { method: 'DELETE' })
    info.value = 'Projet supprimé.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Suppression impossible.' }
  finally { projectBusy.value = false }
}
async function setProjectSharing(id: number, shared: boolean) {
  const project = projects.value.find(p => p.id === id)
  if (projectBusy.value || !project) return
  const question = shared
    ? `Activer le partage en lecture seule de « ${project.name} » ? Cette action modifie la visibilité du projet. Aucun lien n’est généré.`
    : `Arrêter le partage en lecture seule de « ${project.name} » ?`
  if (!window.confirm(question)) return
  projectBusy.value = true
  error.value = ''; info.value = ''
  try {
    await $fetch(`/api/me/projects/${id}`, { method: 'PATCH', body: { visibility: shared ? 'partage_lecture' : 'prive' } })
    info.value = shared ? 'Partage en lecture seule activé.' : 'Partage désactivé.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Modification du partage impossible.' }
  finally { projectBusy.value = false }
}
// Thème réellement appliqué dès l'enregistrement (et au chargement
// depuis la préférence du compte) : clé partagée avec la home,
// événement local pour le shell, persistance base inchangée.
function applyThemePreference(value: unknown) {
  const theme = interfaceThemeFor(value)
  try {
    if (theme === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT))
  } catch { /* thème valable pour la page courante */ }
}
const savingAddress = ref(false)
async function saveProfile() {
  if (savingAddress.value) return
  error.value = ''; info.value = ''
  const { displayName, themePreference } = profile.value
  const billing = Object.fromEntries(BILLING_FIELDS.map(key => [key, profile.value[key]]))
  const preferences = tab.value === 'preferences'
  const body: Record<string, unknown> = preferences ? { themePreference }
    : tab.value === 'profile' ? { displayName, ...billing } : billing
  // Suffixe du titre (SPEC-91) : envoyé uniquement si le plan y donne
  // droit (le serveur refuse Découverte / Maker en 403) ; valider
  // avant l'appel pour un message immédiat, le serveur revalide.
  if (preferences && canTitleSuffix.value) {
    const validation = validateTitleSuffix(profile.value.titleSuffix)
    if (!validation.ok) { error.value = validation.error; return }
    body.titleSuffix = validation.value ?? ''
  }
  savingAddress.value = !preferences && Boolean(billing.billingAddress || billing.billingCity || billing.billingPostalCode)
  try {
    const saved = await $fetch<{ billingSyncPending?: boolean }>('/api/me/profile', { method: 'PATCH', body })
    if (saved?.billingSyncPending)
      error.value = 'Profil enregistré dans l’application. Synchronisation Stripe en attente. Vérifiez vos coordonnées et votre numéro de TVA. Nouvel essai à la prochaine connexion.'
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Enregistrement impossible.'
    return
  } finally {
    savingAddress.value = false
  }
  if (!error.value) info.value = preferences ? 'Préférences enregistrées : thème appliqué.' : 'Profil enregistré.'
  await load()
}
async function createClass(name?: string) {
  try {
    await $fetch('/api/me/classes', { method: 'POST', body: { name: name ?? newClass.value } })
    newClass.value = ''; info.value = 'Classe créée : générez un code de session à fournir à vos élèves.'; await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Création de classe impossible.' }
}
async function renameClass(classId: number, name: string) {
  try { await $fetch(`/api/me/classes/${classId}`, { method: 'PATCH', body: { name } }); info.value = 'Classe renommée.'; await load() }
  catch (e: any) { error.value = e?.data?.statusMessage ?? 'Renommage impossible.' }
}
async function removeClass(classId: number) {
  if (!window.confirm('Supprimer cette classe ? La session sera désactivée ; les projets des élèves restent sur leurs comptes.')) return
  try { await $fetch(`/api/me/classes/${classId}`, { method: 'DELETE' }); delete generatedCodes.value[classId]; info.value = 'Classe supprimée.'; await load() }
  catch (e: any) { error.value = e?.data?.statusMessage ?? 'Suppression impossible.' }
}
async function generateSessionCode(classId: number, durationHours: number) {
  try {
    const result = await $fetch<any>(`/api/me/classes/${classId}/session`, { method: 'POST', body: { durationHours } })
    generatedCodes.value = { ...generatedCodes.value, [classId]: result.code }
    info.value = 'Code de session généré : fournissez-le à vos élèves, il ne sera plus affiché après rechargement.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Génération du code impossible.' }
}
async function toggleSession(classId: number, sessionId: number, activate: boolean, durationHours: number) {
  try {
    await $fetch(`/api/me/classes/${classId}/session/${sessionId}/${activate ? 'activate' : 'deactivate'}`, { method: 'POST', body: { durationHours } })
    info.value = activate ? 'Session activée : vos élèves peuvent la rejoindre avec le code.' : 'Session désactivée : les projets déjà créés dans la classe sont conservés.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Changement de session impossible.' }
}
async function consultClassProject(projectId: number) {
  try { consultation.value = await $fetch<any>(`/api/me/class-projects/${projectId}`) }
  catch (e: any) { error.value = e?.data?.statusMessage ?? 'Consultation impossible.' }
}
async function joinClassSession(code: string) {
  classSessionError.value = ''; error.value = ''
  try {
    const result = await $fetch<any>('/api/me/class-session/join', { method: 'POST', body: { code } })
    classSession.value = result.participation
    info.value = `Session rejointe : ${result.participation.className}. Tout nouveau projet sera enregistré dans cette classe.`
    await load()
  } catch (e: any) { classSessionError.value = e?.data?.statusMessage ?? 'Code invalide : vérifiez le code fourni par votre enseignant.' }
}
// Canal vocal (SPEC-82) : fenêtre séparée, strictement optionnel.
// Ouvrir la fenêtre ne demande pas le micro ; seul le clic de
// jonction dans la fenêtre vocale le fera.
function openVoiceWindow(sessionId?: number) {
  const url = sessionId ? `/vocal?session=${sessionId}` : '/vocal'
  const popup = window.open(url, 'abs-canal-vocal', 'width=760,height=700,menubar=no,toolbar=no,location=no')
  if (!popup) info.value = 'Fenêtre vocale bloquée par le navigateur : autorisez les fenêtres pop-up pour ce site, puis réessayez. La session de classe continue sans le vocal.'
  else popup.focus()
}
async function leaveClassSession() {
  try {
    await $fetch('/api/me/class-session', { method: 'DELETE' })
    classSession.value = null; classSessionError.value = ''
    info.value = 'Vous avez quitté la session. Vos projets de classe existants sont conservés sur votre compte.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Départ de session impossible.' }
}
const securityBusy = ref(false)
function cancelTotp() {
  totp.value = null
  totpCode.value = ''
}
watch(tab, cancelTotp)
async function toggleTotp() {
  if (securityBusy.value) return
  const disable = !!session.value?.totpEnabled
  if (disable && !window.confirm('Désactiver la double authentification de votre compte ?')) return
  securityBusy.value = true
  error.value = ''; info.value = ''
  try {
    if (disable) {
      await $fetch('/api/auth/totp/disable', { method: 'POST' })
      await load()
    } else {
      const result = await $fetch('/api/auth/totp/enroll', { method: 'POST' })
      if (tab.value === 'security') totp.value = result
    }
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Impossible de modifier la double authentification.' }
  finally { securityBusy.value = false }
}
async function verifyTotp() {
  if (securityBusy.value) return
  securityBusy.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/totp/verify', { method: 'POST', body: { code: totpCode.value } })
    info.value = 'Double authentification activée.'
    cancelTotp()
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Code incorrect.' }
  finally { securityBusy.value = false }
}
const hasActivePaidSub = computed(() => !subInfo.value?.isOwner
  && ['maker', 'classe_pro'].includes(subInfo.value?.plan?.code)
  && ['actif', 'essai', 'impaye'].includes(subInfo.value?.subscription?.status ?? ''))
// Actualiser une page laissée ouverte à l'échéance, sans recharger un formulaire en cours.
if (import.meta.client) {
  watch([tab, () => hasActivePaidSub.value && subInfo.value?.subscription?.cancelAt], ([section, end], _, cleanup) => {
    if (!end || !['overview', 'subscription'].includes(section)) return
    const deadline = Date.parse(end)
    if (!Number.isFinite(deadline)) return
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      const remaining = deadline - Date.now()
      if (remaining <= 0) void load()
      else timer = setTimeout(refresh, Math.min(remaining, 2_000_000_000))
    }
    refresh()
    cleanup(() => clearTimeout(timer))
  }, { immediate: true })
}
const isCurrentExact = (p: any) => p.code === subInfo.value?.plan?.code
  && (!hasActivePaidSub.value || period.value === (subInfo.value?.subscription?.billingPeriod ?? 'mensuel'))
async function subscribe(planCode: string) {
  if (!acceptTerms.value) { error.value = 'Veuillez accepter les conditions générales et la renonciation au droit de rétractation pour le contenu numérique avant de payer.'; return }
  error.value = ''
  try {
    if (hasActivePaidSub.value) {
      // Abonnement en cours : jamais de second Checkout, confirmation
      // du changement immédiat avec prorata d'abord.
      const preview = await $fetch<any>('/api/me/billing/plan-change/preview', { method: 'POST', body: { planCode, period: period.value } })
      const target = subInfo.value.plans.find((p: any) => p.code === planCode)
      pendingChange.value = { ...preview, planName: target?.name ?? planCode,
        targetAmountCents: period.value === 'annuel' ? target?.priceYearlyCents : target?.priceMonthlyCents }
      return
    }
    const { url } = await $fetch<any>('/api/me/billing/checkout', { method: 'POST', body: { planCode, period: period.value, promoCode: promoCode.value.trim() || undefined, acceptCgv: acceptTerms.value, cgvVersion: cgvVersion.value ?? undefined } })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Paiement indisponible.' }
}
async function confirmChange() {
  const pending = pendingChange.value
  if (!pending) return
  try {
    const result = await $fetch<any>('/api/me/billing/checkout', { method: 'POST', body: { planCode: pending.planCode, period: pending.period, acceptCgv: acceptTerms.value, cgvVersion: cgvVersion.value ?? undefined } })
    pendingChange.value = null
    info.value = result.trialing
      ? `Plan changé immédiatement pour ${pending.planName}, sans nouvel essai : votre essai en cours se termine le ${new Date(result.trialEndsAt).toLocaleDateString('fr-FR')}, le nouveau plan sera facturé à partir de cette date.`
      : result.prorationCents > 0
        ? `Plan changé immédiatement pour ${pending.planName} : prorata de ${euros(result.prorationCents)} TTC facturé tout de suite par Stripe, facture Abby à suivre dans vos factures.`
        : result.prorationCents < 0
          ? `Plan changé immédiatement pour ${pending.planName} : prorata de ${euros(-result.prorationCents)} TTC crédité sur votre solde Stripe, déduit de vos prochaines factures.`
          : `Plan changé immédiatement pour ${pending.planName} avec prorata calculé par Stripe, sans second abonnement ni nouvel essai.`
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Changement de plan impossible.' }
}
const pendingChangeText = computed(() => {
  const pc = pendingChange.value
  if (!pc) return ''
  if (pc.trialing)
    return `Changement immédiat pour ${pc.planName} (${pc.period}), sans nouvel essai : votre essai en cours se termine le ${new Date(pc.trialEndsAt).toLocaleDateString('fr-FR')} et rien n'est prélevé maintenant. Le nouveau plan (${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}) sera facturé à partir de cette date, sur le même abonnement.`
  if (pc.estimateCents > 0)
    return `Changement immédiat pour ${pc.planName} (${pc.period}) sur votre abonnement actuel, sans nouvel essai : environ ${euros(pc.estimateCents)} TTC de prorata seront facturés tout de suite pour le reste de la période en cours (montant exact calculé par Stripe), puis ${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}.`
  if (pc.estimateCents < 0)
    return `Changement immédiat pour ${pc.planName} (${pc.period}) sur votre abonnement actuel, sans nouvel essai : environ ${euros(-pc.estimateCents)} TTC de prorata vous seront crédités sur votre solde Stripe et déduits de vos prochaines factures, puis ${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}.`
  return `Changement immédiat pour ${pc.planName} (${pc.period}) sur votre abonnement actuel, sans nouvel essai : la nouvelle période démarre maintenant, Stripe facture le nouveau plan et crédite au prorata le temps non utilisé de l'ancienne période (montant exact calculé par Stripe), puis ${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}.`
})
const syncing = ref(false)
async function syncPlan() {
  if (syncing.value) return
  syncing.value = true
  error.value = info.value = ''
  try {
    const result = await $fetch<{ plan: string, invoice: string }>('/api/me/billing/sync', { method: 'POST', body: {} })
    await load()
    if (!error.value) info.value = `Abonnement ${result.plan} synchronisé.` + (result.invoice === 'retry' ? ' La facture Abby reste à traiter.' : '')
  } catch {
    error.value = 'Impossible de confirmer votre abonnement. Si vous avez déjà souscrit, ne payez pas à nouveau. Réessayez ou contactez le support.'
  } finally { syncing.value = false }
}
async function scheduleDiscovery() {
  if (syncing.value || !hasActivePaidSub.value) return
  syncing.value = true
  error.value = info.value = ''
  try {
    await $fetch('/api/me/billing/cancel', { method: 'POST', body: { confirm: true, subscriptionId: subInfo.value.subscription.id } })
    pendingChange.value = null
    if (isCheckout.value) await navigateTo(dashboardTabPath('subscription'), { replace: true })
    await load()
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Résiliation non confirmée. Vérifiez votre abonnement avant de réessayer.'
  } finally { syncing.value = false }
}
async function openPortal() {
  try {
    const { url } = await $fetch<any>('/api/me/billing/portal', { method: 'POST' })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Portail indisponible.' }
}
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
const menuOpen = ref(false)
const navIcons: Record<string, string> = {
  overview: '⌂', projects: '▦', classes: '🎓', classProjects: '▤', profile: '👤',
  subscription: '◇', invoices: '▧', security: '⚿', preferences: '⚙', help: '?',
}
const initials = computed(() => {
  const names = session.value?.user?.displayName?.trim().split(/\s+/) ?? []
  return [names[0], names.length > 1 ? names.at(-1) : ''].map(part => part?.[0] ?? '').join('').toUpperCase() || '•'
})
function dashboardDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
}
const recentActivity = computed(() => [
  ...projects.value.map(project => ({
    id: 'project-' + project.id,
    title: 'Projet « ' + project.name + ' »',
    date: project.updatedAt,
    detail: 'Dernière modification',
    href: '/editor/?projet=' + project.id,
  })),
  ...invoices.value.map(invoice => ({
    id: 'invoice-' + invoice.id,
    title: (invoice.kind === 'avoir' ? 'Avoir' : 'Facture') + ' #' + invoice.id,
    date: invoice.createdAt,
    detail: euros(invoice.amountCents) + ' · ' + invoice.status,
    href: dashboardTabPath('invoices'),
  })),
].filter(item => item.date).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 3))
const navigation = ref<HTMLElement>()
function revealCurrentTab() {
  const nav = navigation.value
  const current = nav?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return
  const left = current.offsetLeft
  const right = left + current.offsetWidth
  if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth)
    nav.scrollLeft = left - 8
}
async function toggleMenu() {
  menuOpen.value = !menuOpen.value
  await nextTick()
  if (menuOpen.value) navigation.value?.querySelector<HTMLElement>('[aria-current="page"]')?.focus()
  else document.querySelector<HTMLElement>('[aria-controls="dashboard-nav"]')?.focus({ preventScroll: true })
}
onMounted(revealCurrentTab)
watch(() => route.fullPath, () => { menuOpen.value = false })
watch([tab, menuOpen], () => {
  if (!menuOpen.value) revealCurrentTab()
}, { flush: 'post' })
</script>
<template>
  <SaasShell title="Mon espace client" :title-suffix="brandSuffix" :initial-theme="interfaceThemeFor(profile.themePreference)">
    <template #dashboard="{ logout }">
      <DashboardHeader :name="session?.user.displayName" :email="session?.user.email" :initials="initials"
        :title-suffix="brandSuffix" :plan="session?.plan?.name" :expanded="menuOpen"
        @toggle="toggleMenu" @logout="logout" />
      <div :class="$style.layout">
        <nav id="dashboard-nav" ref="navigation" :class="[$style.side, menuOpen && $style.expanded]"
          aria-label="Sections de mon espace" @keydown.esc.prevent="menuOpen && toggleMenu()">
          <div v-for="[group, items] in visibleGroups" :key="group" :class="$style.navGroup">
            <h2 :class="$style.sideGroup">{{ group }}</h2>
            <NuxtLink v-for="[key, label] in items" :key="key" :to="dashboardTabPath(key)" :class="$style.sideTab"
              :data-tab="key" :aria-current="tab === key ? 'page' : undefined" @click="menuOpen = false">
              <span :class="$style.symbol" aria-hidden="true">{{ navIcons[key] }}</span>{{ label }}
            </NuxtLink>
          </div>
          <div v-if="session?.isOwner" :class="$style.navGroup">
            <h2 :class="$style.sideGroup">Propriétaire</h2>
            <NuxtLink to="/admin" :class="$style.sideTab"><span :class="$style.symbol" aria-hidden="true">⚙</span>Administration</NuxtLink>
          </div>
          <div :class="$style.mobileActions">
            <button type="button" :class="ui.secondary" @click="logout">Se déconnecter</button>
            <button type="button" :class="ui.link" @click="toggleMenu">Fermer le menu</button>
          </div>
        </nav>
        <main :class="[$style.content, ui.stack]" @click="menuOpen = false" @focusin="menuOpen = false">
          <p v-if="error" :class="ui.error" role="alert">{{ error }}</p>
          <p v-if="info" :class="ui.info" role="status">{{ info }}</p>
          <DashboardSettingsSearch v-if="!isCheckout" :available-tabs="visibleGroups.flatMap(([, items]) => items.map(([key]) => key))"
            @navigate="navigateTab" />
          <template v-if="tab === 'overview' && overview">
            <div>
              <h2 :class="ui.pageTitle">Bonjour {{ overview.user.displayName }} 👋</h2>
              <p :class="ui.subtitle">Votre espace personnel — uniquement vos projets, votre usage et votre compte.</p>
              <div :class="[ui.actions, $style.shortcuts]">
                <NuxtLink :class="ui.primary" to="/dashboard/projets#nouveau-projet">+ Nouveau projet</NuxtLink>
                <button type="button" :class="ui.secondary" aria-label="Importer .ino / .hex" @click="importOpen = true">
                  Importer
                  <img src="/figma-dashboard/ino.svg" alt="" width="20" height="20" />
                  <img src="/figma-dashboard/hex.svg" alt="" width="20" height="20" />
                </button>
              </div>
            </div>
            <section :class="ui.panel">
              <div>
                <h3 :class="ui.title">Plan {{ overview.plan.name }}<template v-if="overview.isOwner"> · propriétaire</template><template v-else-if="hasActivePaidSub && overview.subscription?.billingPeriod"> — {{ overview.subscription.billingPeriod }}</template></h3>
                <p :class="ui.muted">
                  <template v-if="overview.isOwner">Abonnement interne gratuit, sans limites</template>
                  <template v-else-if="overview.plan.code === 'decouverte'">Gratuit, sans renouvellement</template>
                  <template v-else-if="overview.subscription?.billingPeriod === 'annuel'">{{ euros(overview.plan.priceYearlyCents) }} TTC / an</template>
                  <template v-else>{{ euros(overview.plan.priceMonthlyCents) }} TTC / mois</template>
                  <template v-if="hasActivePaidSub && overview.subscription?.cancelAt"> · retour à Découverte le {{ dashboardDate(overview.subscription.cancelAt) }}</template>
                  <template v-else-if="nextBillingDate"> · prochaine échéance le {{ dashboardDate(nextBillingDate) }}</template>
                </p>
              </div>
              <div :class="ui.actions">
                <span :class="ui.badge">Plan actuel</span>
                <span :class="overview.subscription?.status === 'impaye' ? ui.error : ui.success">{{ overview.plan.code === 'decouverte' ? 'Actif' : overview.subscription?.status ?? 'Actif' }}</span>
              </div>
              <div :class="[ui.actions,$style.planActions]">
                <NuxtLink :class="ui.primary" to="/dashboard/abonnement">Gérer mon abonnement</NuxtLink>
                <NuxtLink :class="ui.secondary" to="/dashboard/factures">Mes factures</NuxtLink>
              </div>
            </section>
            <section :class="ui.panel">
              <div>
                <h3 :class="ui.title">Projets récents</h3>
                <p :class="ui.muted">{{ overview.projects.length ? 'Reprenez vos derniers projets cloud là où vous les avez laissés.' : 'Aucun projet cloud pour le moment.' }}</p>
              </div>
              <ul v-if="overview.projects.length" :class="ui.list">
                <li v-for="p in overview.projects.slice(0, 3)" :key="p.id">
                  <div :class="$style.item">
                    <strong>{{ p.name }}</strong>
                    <span :class="ui.muted">Modifié le {{ dashboardDate(p.updatedAt) }}<template v-if="p.classId"> · Classe {{ p.className }}</template><template v-else-if="p.description"> · {{ p.description }}</template></span>
                  </div>
                  <div :class="ui.actions">
                    <span :class="ui.badge">{{ p.visibility === 'partage_lecture' ? 'Partagé' : 'Cloud' }}</span>
                    <NuxtLink :to="'/editor/?projet=' + p.id" :class="[ui.secondary,$style.open]">Ouvrir</NuxtLink>
                  </div>
                </li>
              </ul>
              <NuxtLink :class="[ui.secondary,$style.more]" to="/dashboard/projets">Voir tous mes projets →</NuxtLink>
            </section>
            <section :class="ui.panel">
              <div>
                <h3 :class="ui.title">Votre usage</h3>
                <p v-if="hasActivePaidSub && overview.subscription?.currentPeriodStart && overview.subscription.currentPeriodEnd" :class="ui.muted">
                  Période en cours · {{ dashboardDate(overview.subscription.currentPeriodStart) }} → {{ dashboardDate(overview.subscription.currentPeriodEnd) }}
                </p>
              </div>
              <div>
                <div :class="ui.row"><strong>Projets cloud</strong><span :class="ui.muted">{{ overview.projectCount }} / {{ overview.plan.maxCloudProjects ?? 'illimités' }}</span></div>
                <div v-if="overview.plan.maxCloudProjects" :class="$style.gaugeBar" role="progressbar" aria-label="Projets cloud utilisés"
                  :aria-valuenow="overview.projectCount" aria-valuemin="0" :aria-valuemax="overview.plan.maxCloudProjects">
                  <i :style="{ width: Math.min(100, overview.projectCount / overview.plan.maxCloudProjects * 100) + '%' }" />
                </div>
              </div>
              <p v-if="overview.classProjectCount" :class="ui.muted">{{ overview.classProjectCount }} projet(s) de classe, hors quota personnel.</p>
              <p :class="ui.row"><strong>Historique de versions :</strong> <span :class="ui.muted">{{ overview.plan.maxHistoryVersions ? overview.plan.maxHistoryVersions + ' versions' : 'illimité' }}</span></p>
              <p :class="ui.row"><strong>Sièges classe</strong><span :class="ui.muted">{{ overview.plan.classesEnabled ? 'Inclus dans Classe & Pro' : 'Non inclus dans ' + overview.plan.name }}</span></p>
              <p :class="ui.row"><strong>{{ overview.totpEnabled ? '2FA active' : '2FA inactive' }}</strong><NuxtLink :class="ui.link" to="/dashboard/securite">Gérer la sécurité</NuxtLink></p>
            </section>
            <section v-if="recentActivity.length" :class="ui.panel">
              <div><h3 :class="ui.title">Activité récente</h3><p :class="ui.muted">Sur votre compte uniquement</p></div>
              <ul :class="ui.list">
                <li v-for="event in recentActivity" :key="event.id">
                  <NuxtLink :class="$style.item" :to="event.href">
                    <strong>{{ event.title }}</strong>
                    <span :class="ui.muted">{{ dashboardDate(event.date) }} · {{ event.detail }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </section>
            <ClassSessionCard :participation="classSession" :error="classSessionError" @join="joinClassSession" @leave="leaveClassSession" @open-voice="openVoiceWindow(classSession?.sessionId)" />
          </template>
          <DashboardProjectsPanel v-else-if="tab === 'projects'" v-model="newProject" :projects="projects"
            :plan-name="session?.plan?.name" :class-session="classSession" :can-share="session?.editor?.sharing"
            :busy="projectBusy" :open-new="route.hash === '#nouveau-projet'" @dismiss="dismissNewProject"
            @create="createProject" @share="setProjectSharing" @remove="removeProject" @import="importOpen = true" />
          <section v-else-if="tab === 'classes'" :class="ui.stack">
            <div>
              <h2 :class="ui.pageTitle">Ma classe</h2>
              <p :class="ui.subtitle">Gérez vos classes et partagez un code de session avec vos élèves, quel que soit leur abonnement.</p>
            </div>
            <TeacherClassesPanel v-if="planAllowsClasses(subInfo?.plan)" :classes="classes" :generated-codes="generatedCodes"
              @create="createClass" @rename="renameClass" @remove="removeClass" @generate="generateSessionCode" @toggle="toggleSession" @open-voice="(_classId, sessionId) => openVoiceWindow(sessionId)" />
            <p v-else>Ma classe est incluse dans le plan Classe &amp; Pro. <button type="button" :class="ui.link" @click="goTab('subscription')">Voir les offres</button></p>
          </section>
          <section v-else-if="tab === 'classProjects'" :class="ui.stack">
            <div>
              <h2 :class="ui.pageTitle">Projets par classe</h2>
              <p :class="ui.subtitle">Consultez les projets de vos élèves ou ouvrez une copie locale dans l’éditeur.</p>
            </div>
            <ClassProjectsPanel v-if="planAllowsClasses(subInfo?.plan)" :groups="classProjectGroups" :consultation="consultation" @consult="consultClassProject" />
            <p v-else>Les projets par classe sont inclus dans le plan Classe &amp; Pro. <button type="button" :class="ui.link" @click="goTab('subscription')">Voir les offres</button></p>
          </section>
          <section v-else-if="tab === 'profile'" :class="$style.flatSection">
            <div>
              <h2 :class="ui.pageTitle">Mon profil</h2>
              <p :class="ui.subtitle">Gérez votre identité et vos coordonnées de facturation.</p>
            </div>
            <form :class="[ui.panel,$style.profile]" @submit.prevent="saveProfile">
              <div :class="ui.actions">
                <span :class="$style.avatar">{{ initials }}</span>
                <div :class="$style.item">
                  <h3 :class="ui.title">{{ session?.user.displayName }}</h3>
                  <span :class="ui.muted">
                    <template v-if="overview?.user.createdAt">Membre depuis le {{ dashboardDate(overview.user.createdAt) }} · </template>
                    <span :class="ui.badge">{{ session?.plan?.name }}</span>
                  </span>
                </div>
              </div>
              <fieldset>
                <legend>Identité</legend>
                <label :class="ui.field">Nom affiché<input v-model="profile.displayName" autocomplete="name" required /></label>
                <label :class="ui.field">Email de connexion<input :value="profile.email" type="email" disabled /></label>
              </fieldset>
              <fieldset>
                <legend>Facturation</legend>
                <label :class="ui.field">Nom facturé<input v-model="profile.billingName" placeholder="Nom ou raison sociale" autocomplete="organization" /></label>
                <label :class="ui.field">TVA intracommunautaire<input v-model="profile.billingVatNumber" placeholder="Facultatif" /></label>
              </fieldset>
              <fieldset>
                <legend>Adresse</legend>
                <DashboardAddress v-model="profile" :saving="savingAddress" />
              </fieldset>
              <div :class="ui.actions">
                <button :class="ui.primary">Enregistrer mon profil</button>
                <p :class="ui.muted">Sans nom facturé, vos factures reprendront le nom affiché.</p>
              </div>
            </form>
          </section>
          <DashboardBilling
            v-else-if="tab === 'subscription' && subInfo"
            v-model:period="period" v-model:accepted="acceptTerms" v-model:code="promoCode"
            :syncing="syncing" @sync="syncPlan" :billing="subInfo" :member-since="overview?.user.createdAt"
            :selected-code="isCheckout ? preselectedPlan : ''" :active="hasActivePaidSub" :is-current="isCurrentExact"
            :cgv-version="cgvVersion" :promo="validatedPromo" :promo-info="promoInfo" :promo-error="promoError"
            :pending="pendingChangeText" :next-date="nextBillingDate"
            @validate="validatePromo" @subscribe="subscribe" @portal="openPortal" @discovery="scheduleDiscovery" @classes="goTab('classes')"
            @confirm="confirmChange" @cancel="pendingChange = null"
          >
            <DashboardBillingHistory recent :invoices="invoices" :next-date="nextBillingDate" />
          </DashboardBilling>
          <DashboardInvoices v-else-if="tab === 'invoices'" v-model="profile"
            :saving="savingAddress" :invoices="invoices" :next-date="nextBillingDate" @save="saveProfile" />
          <section v-else-if="tab === 'security'" :class="$style.flatSection">
            <div>
              <h2 :class="ui.pageTitle">Sécurité de mon compte</h2>
              <p :class="ui.subtitle">Mot de passe, double authentification et accès à vos données.</p>
            </div>
            <DashboardPassword />
            <section :class="ui.panel">
              <div>
                <h3 :class="ui.title">Double authentification (2FA)</h3>
                <p :class="ui.muted">Ajoutez un code à usage unique fourni par votre application d’authentification.</p>
              </div>
              <div :class="ui.row">
                <div>
                  <strong>Double authentification {{ session?.totpEnabled ? 'activée' : 'désactivée' }}</strong>
                  <p :class="ui.muted">{{ session?.adminRole ? 'Obligatoire pour les administrateurs.' : 'Recommandée pour protéger vos projets et ceux de vos élèves.' }}</p>
                </div>
                <button type="button" role="switch" aria-label="Double authentification" :aria-checked="!!session?.totpEnabled"
                  :disabled="!!totp || securityBusy || !!(session?.adminRole && session.totpEnabled)" :class="$style.switch" @click="toggleTotp">
                  <DashboardIcon :name="session?.totpEnabled ? 'switch-on' : 'switch-off'"
                    :mobile-name="session?.totpEnabled ? 'mobile-switch-on' : 'mobile-switch-off'" :width="44" :height="24" />
                </button>
              </div>
              <form v-if="totp && !session?.totpEnabled" :class="ui.stack" @submit.prevent="verifyTotp">
                <img :src="totp.qrDataUrl" alt="QR code d’enrôlement TOTP" width="220" height="220" />
                <p>Scannez le QR code avec votre application ou saisissez la clé <code>{{ totp.secret }}</code>.</p>
                <label :class="ui.field">Code à 6 chiffres<input v-model="totpCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required /></label>
                <div :class="ui.actions">
                  <button :class="ui.primary" :disabled="securityBusy">Confirmer</button>
                  <button type="button" :class="ui.secondary" @click="cancelTotp">Annuler</button>
                </div>
              </form>
            </section>
            <section :class="ui.panel">
              <h3 :class="ui.title">Sessions et appareils</h3>
              <div :class="ui.row">
                <div><strong>Cet appareil</strong><p :class="ui.muted">{{ session?.user.email }}</p></div>
                <span :class="ui.success">Session actuelle</span>
              </div>
              <div><button :class="ui.secondary" type="button" @click="logout">Se déconnecter de tous les appareils</button></div>
            </section>
            <section :class="ui.panel">
              <div>
                <h3 :class="ui.title">Mes données</h3>
                <p :class="ui.muted">Téléchargez une copie de vos données au format JSON.</p>
              </div>
              <div><a href="/api/me/export" download="mes-donnees.json" :class="ui.secondary">Exporter mes données</a></div>
            </section>
            <section :class="[ui.panel,$style.danger]">
              <div>
                <h3 :class="ui.title">Supprimer mon compte</h3>
                <p :class="ui.muted">Pendant la bêta, le support traite les demandes de suppression. Pensez à exporter vos données avant de le contacter.</p>
              </div>
              <div><NuxtLink to="/dashboard/aide" :class="ui.secondary">Accéder à l’aide et au support</NuxtLink></div>
            </section>
          </section>
          <template v-else-if="tab === 'preferences'">
            <div>
              <h2 :class="ui.pageTitle">Préférences</h2>
              <p :class="ui.subtitle">Personnalisez votre espace et la recherche par IA dans ce navigateur.</p>
            </div>
            <form :class="ui.stack" @submit.prevent="saveProfile">
              <ThemePreferenceCards v-model="profile.themePreference" />
              <section :class="ui.panel" aria-labelledby="title-suffix">
                <h3 id="title-suffix" :class="ui.title">Titre personnalisé</h3>
                <label :class="ui.field">Suffixe du titre
                  <input v-model="profile.titleSuffix" data-title-suffix-input
                    :maxlength="TITLE_SUFFIX_MAX_LENGTH" :disabled="!canTitleSuffix"
                    aria-describedby="title-suffix-note" placeholder="Ex. ICARE" />
                </label>
                <p v-if="canTitleSuffix" id="title-suffix-note" :class="ui.muted" data-title-suffix-preview>
                  L’en-tête affichera « {{ brandHeaderLine(titleSuffixPreview) }} » et le pied de page « {{ brandFooterTitle(titleSuffixPreview) }} ».
                  {{ TITLE_SUFFIX_MAX_LENGTH }} caractères maximum, lettres, chiffres, espaces, tirets, apostrophes, &amp;, . et +.
                  Effacez le champ et enregistrez pour revenir à l’affichage par défaut.
                </p>
                <p v-else id="title-suffix-note" :class="ui.muted">
                  Le suffixe personnalisé du titre est inclus dans le plan Classe &amp; Pro.
                  <button type="button" :class="ui.link" @click="goTab('subscription')">Voir les offres</button>
                </p>
                <div :class="ui.actions">
                  <button type="submit" :class="ui.primary">Enregistrer</button>
                </div>
              </section>
            </form>
            <LocalAiSearchPreference />
          </template>
          <HelpSupportPanel v-else-if="tab === 'help'" @navigate="navigateTab" />
        </main>
      </div>
      <!-- Page enfant de l’onglet (/dashboard/<onglet>) : le contenu est
           rendu par cette page parente selon l’URL, l’enfant ne fait que
           matérialiser la route distincte de chaque onglet. -->
      <NuxtPage />
      <ImportSketchModal v-if="importOpen" :can-import="canImportSketch" :plan-name="session?.plan?.name" @close="importOpen = false" @imported="onSketchImported" />
    </template>
  </SaasShell>
</template>
<style module>
.layout { display:grid; grid-template-columns:264px minmax(0,1fr); align-items:start; flex:1; width:100%; max-width:1440px; margin-inline:auto; }
.side { display:grid; padding:28px 20px; gap:22px; background:var(--dash-sidebar); }
.navGroup { display:grid; gap:6px; }
.sideGroup { text-transform:uppercase; color:var(--saas-muted); font-weight:700; font-size:11px; }
.sideTab { display:flex; align-items:center; min-height:40px; padding:10px 14px; border-radius:10px; text-decoration:none; font-size:14px; font-weight:600; color:var(--saas-label); }
.sideTab:hover { background:var(--dash-soft); color:var(--saas-link); }
.sideTab[aria-current] { color:var(--dash-on-accent); background:var(--dash-accent); }
.symbol,.mobileActions { display:none; }
.content { padding:40px; }
.flatSection { composes: stack from '../assets/css/dashboard.module.css'; }
.shortcuts { margin-top:20px; }
.item { display:grid; gap:2px; min-width:0; flex:1; color:inherit; text-decoration:none; }
a.item:hover strong { color:var(--saas-link); text-decoration:underline; }
.item strong { font-weight:600; }
.open { padding:8px 16px; min-height:38px; }
.more { justify-self:start; }
.gaugeBar { height:8px; margin-top:8px; background:var(--dash-divider); border-radius:8px; overflow:hidden; }
.gaugeBar i { display:block; height:100%; border-radius:inherit; background:#14b8a6; }
.avatar { width:64px; display:grid; place-items:center; padding:4px; background:var(--dash-accent); color:var(--dash-on-accent); border-radius:999px; font-size:20px; font-weight:700; }
.profile fieldset { display:grid; min-width:0; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
.profile legend { font-weight:600; margin-bottom:8px; }
.danger { background:light-dark(#fff7f7,#2a1416); border-color:light-dark(#fecaca,#7f393a); }
.switch { display:flex; align-items:center; min-height:40px; }
@media (min-width:801px) and (max-width:1100px) {
  .layout { grid-template-columns:215px minmax(0,1fr); }
  .content { padding:24px; }
  .side { padding-inline:10px; }
}
@media (max-width:800px) {
  .layout { display:block; }
  .content { padding:16px; }
  .side {
    position:fixed; z-index:20; inset:auto 0 0; display:flex; gap:4px;
    padding:8px 8px calc(8px + env(safe-area-inset-bottom)); background:var(--dash-header);
    border-top:1px solid var(--dash-divider); overflow-x:auto; overscroll-behavior:contain;
    scrollbar-width:none; scroll-snap-type:x proximity;
  }
  .navGroup { display:contents; }
  .sideGroup { display:none; }
  .sideTab { flex:0 0 calc((100% - 12px) / 4); justify-content:center; flex-direction:column; gap:2px; padding:6px 4px; border-radius:12px; font-size:10px; line-height:14px; min-height:50px; text-align:center; scroll-snap-align:start; color:var(--saas-muted); }
  .sideTab[data-tab="classProjects"] { order:1; }
  .sideTab[aria-current] { background:var(--dash-soft); color:var(--saas-link); }
  .symbol { display:block; font-size:15px; line-height:21px; }
  .expanded { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); padding:16px; max-height:85dvh; gap:10px; box-shadow:0 -12px 48px #02061740; overflow-y:auto; }
  .expanded .sideTab { font-size:13px; flex-direction:row; gap:8px; order:0; }
  .expanded .mobileActions { grid-column:1/-1; display:grid; gap:10px; }
  .content .shortcuts { margin-top:14px; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
  .shortcuts > :last-child { grid-column:1 / -1; }
  .shortcuts > * { padding-inline:4px; }
  .content .planActions > * { padding:0; border:0; min-height:32px; color:var(--saas-link); background:transparent; font-size:13px; }
  .item { flex-basis:100%; }
  .content .more { justify-self:center; color:var(--saas-link); border:0; }
  .profile fieldset { grid-template-columns:minmax(0,1fr); }
  .switch img { width:46px; height:27px; }
}
@media (max-width:360px) {
  .content .shortcuts { grid-template-columns:minmax(0,1fr); }
}
</style>
