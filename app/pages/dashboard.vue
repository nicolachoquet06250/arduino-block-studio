<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { decodeCloudProject } from '#shared/saas/cloudProject'
import { formatPrice, planAllowsClasses, planByCode } from '#shared/saas/plans'
import { authPathWithRedirect } from '#shared/saas/authRedirect'
import { dashboardTabKeyFromLegacyOnglet, dashboardTabKeyFromSlug, dashboardTabLabel, dashboardTabPath } from '#shared/saas/dashboardTabs'
import { interfaceThemeFor, normalizeThemePreference, THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from '#shared/saas/themePreference'
import { profileFormValues } from '#shared/saas/profile'
import { brandFooterTitle, brandHeaderLine, normalizeTitleSuffix, planAllowsTitleSuffix, validateTitleSuffix, TITLE_SUFFIX_MAX_LENGTH } from '#shared/saas/titleSuffix'
import { setBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
const mobileNavOpen = ref(false)
const menuButton = ref<HTMLButtonElement>()
function closeMobileNav() { mobileNavOpen.value = false }
function dismissMobileNav() {
  if (!mobileNavOpen.value) return
  closeMobileNav()
  menuButton.value?.focus()
}
function onMenuFocusOut(event: FocusEvent) {
  const menu = event.currentTarget as HTMLElement
  if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) closeMobileNav()
}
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
  projectQuery.value = ''
  error.value = ''
  info.value = `Projet « ${result.name} » importé (${result.blockCount} blocs reconstitués)${result.scope === 'classe' ? ' dans la classe de la session active' : ''} : retrouvez-le dans « Mes projets ».${result.warnings.length ? ` Avertissements : ${result.warnings.join(' ; ')}` : ''}`
  await load()
  await goTab('projects')
}
async function validatePromo() {
  promoInfo.value = ''; promoError.value = ''
  try {
    const result = await $fetch<any>('/api/me/billing/promo/validate', { method: 'POST', body: { code: promoCode.value } })
    promoInfo.value = `Code ${result.promo.code} valide : ${result.promo.percentOff ? `-${result.promo.percentOff} %` : `-${euros(result.promo.amountOffCents)}`}${result.promo.scope === 'assigne' ? ' (assigné à votre compte)' : ''}. Il sera appliqué au paiement.`
  } catch (e: any) { promoError.value = e?.data?.statusMessage ?? 'Code promo invalide.' }
}
// Changement de plan sur abonnement en cours (ADR-0036) : confirmation
// explicite avec prorata annoncé avant l'appel serveur (estimation
// calculée côté serveur quand elle est honnête, sinon mention Stripe).
const pendingChange = ref<any>(null)
// « Ma classe » masqué hors Classe & Pro / propriétaire (plan réel chargé).
const canManageClasses = computed(() => planAllowsClasses(subInfo.value?.plan))
const shortcutIcons: Record<string, string> = { overview: '⌂', projects: '▦', classes: '🎓', subscription: '◇', profile: '👤' }
const mobileShortcuts = computed(() => [
  'overview', 'projects', canManageClasses.value ? 'classes' : 'subscription', 'profile',
])
const visibleGroups = computed(() => groups
  .map(([group, items]) => [group, items.filter(([key]) => !['classes', 'classProjects'].includes(key) || canManageClasses.value)] as const)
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
  closeMobileNav()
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
  profile.value = { ...profileFormValues(data.overview.user), themePreference: normalizeThemePreference(data.overview.user.themePreference) }
  projects.value = [...data.projects].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  invoices.value = [...data.invoices].sort((a, b) => Date.parse(b.issuedAt ?? b.createdAt) - Date.parse(a.issuedAt ?? a.createdAt))
  subInfo.value = data.subInfo
  classes.value = data.classes
  classProjectGroups.value = data.classProjectGroups
  classSession.value = data.overview.classSession ?? null
  cgvVersion.value = data.cgvVersion
}
async function load() {
  try {
    applyDashboardData(await fetchDashboardData($fetch))
    applyThemePreference(profile.value.themePreference)
    setBrandTitleSuffix(session.value?.user?.titleSuffix)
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
  const { data: initialDashboard, error: initialError } = await useAsyncData(
    'dashboard-initial',
    () => fetchDashboardData(requestFetch),
    {
      // Hydratation : réutiliser le payload SSR (aucun second appel).
      // Navigation client ultérieure vers le dashboard : recharger,
      // jamais de données périmées d'une visite précédente.
      getCachedData: (key: string, nuxtApp: any, ctx: any) =>
        ctx.cause === 'initial' ? nuxtApp.payload.data[key] : undefined,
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
  // Synchronisations purement navigateur (localStorage, état partagé
  // du suffixe pour les autres pages) : le contenu, lui, est déjà là.
  if (session.value) {
    applyThemePreference(profile.value.themePreference)
    setBrandTitleSuffix(session.value?.user?.titleSuffix)
  }
})
const projectQuery = ref('')
const projectNameField = ref<HTMLInputElement>()
const newProjectButton = ref<HTMLButtonElement>()
const requestedCreation = tab.value === 'projects' && route.query.nouveau === '1'
const creatingProject = ref(requestedCreation || (tab.value === 'projects' && projects.value.length === 0))
onMounted(async () => {
  if (!requestedCreation) return
  // Ouvrir dès le rendu serveur, puis consommer la demande de l’accueil.
  // Un rechargement ne doit pas rouvrir le formulaire après annulation.
  const query = { ...route.query }
  delete query.nouveau
  await navigateTo({ path: route.path, query, hash: route.hash }, { replace: true })
  projectNameField.value?.focus()
})
async function startProject() {
  if (tab.value !== 'projects') await goTab('projects')
  creatingProject.value = true
  await nextTick()
  projectNameField.value?.focus()
}
function cancelProject() {
  creatingProject.value = false
  newProjectButton.value?.focus()
}
const greetingName = computed(() => String(overview.value?.user.displayName ?? '').trim().split(/\s+/)[0])
const demoLabel = computed(() => {
  if (!session.value?.devMode) return ''
  if (tab.value === 'classes') return 'Exemple Classe & Pro'
  return ['overview', 'projects', 'subscription', 'invoices'].includes(tab.value) ? 'Données d’exemple' : ''
})
const visibleProjects = computed(() => {
  const search = projectQuery.value.trim().toLocaleLowerCase('fr')
  return projects.value.filter(p => [p.name, p.description, p.className].some(value => value?.toLocaleLowerCase('fr').includes(search)))
})
const activity = computed(() => [
  ...projects.value.map(p => ({ id: 'p' + p.id, date: p.updatedAt, label: 'Projet « ' + p.name + ' » enregistré' })),
  ...invoices.value.map(i => ({ id: 'i' + i.id, date: i.issuedAt, label: (i.kind === 'avoir' ? 'Avoir' : 'Facture') + ' n° ' + i.id + ' disponible' })),
].filter(e => e.date).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 3))
const identityInitials = computed(() => String(overview.value?.user.displayName ?? '').trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase())
const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
const projectLabel = (p: any) => p.classId ? (p.className ? 'Classe : ' + p.className : 'Classe') : p.visibility === 'partage_lecture' ? 'Partagé' : 'Cloud'
async function createProject(original?: any) {
  error.value = ''
  try {
    const name = original ? ('Copie de ' + original.name).slice(0, 160) : newProject.value
    const content = original ? decodeCloudProject(original.blocks, original.name) : undefined
    // Le doublon a sa propre identité cloud, sans lien avec le projet local initial.
    if (content) delete content.localId
    const result = await $fetch<any>('/api/me/projects', { method: 'POST', body: { name, content, description: original?.description } })
    if (!original) { newProject.value = ''; creatingProject.value = false }
    projectQuery.value = ''
    info.value = result.scope === 'classe'
      ? `Projet créé dans la classe ${result.classSession?.className ?? ''} : il est visible par votre enseignant dans « Projets par classe ».`
      : 'Projet créé.'
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Création impossible.' }
}
async function removeProject(id: number) {
  await $fetch(`/api/me/projects/${id}`, { method: 'DELETE' }); await load()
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
async function saveProfile() {
  error.value = ''
  const body: Record<string, any> = { ...profile.value }
  // Suffixe du titre (SPEC-91) : envoyé uniquement si le plan y donne
  // droit (le serveur refuse Découverte / Maker en 403) ; valider
  // avant l'appel pour un message immédiat, le serveur revalide.
  if (canTitleSuffix.value) {
    const validation = validateTitleSuffix(body.titleSuffix)
    if (!validation.ok) { error.value = validation.error; return }
    body.titleSuffix = validation.value ?? ''
  } else {
    delete body.titleSuffix
  }
  try {
    await $fetch('/api/me/profile', { method: 'PATCH', body })
  } catch (e: any) {
    error.value = e?.data?.statusMessage ?? 'Enregistrement impossible.'
    return
  }
  applyThemePreference(profile.value.themePreference)
  if (canTitleSuffix.value) setBrandTitleSuffix(body.titleSuffix)
  info.value = tab.value === 'preferences' ? 'Préférences enregistrées : thème appliqué.' : 'Profil enregistré.'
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
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordError = ref('')
const passwordUpdated = ref(false)
watch(tab, () => {
  currentPassword.value = newPassword.value = confirmPassword.value = passwordError.value = ''
  passwordUpdated.value = false
  projectQuery.value = ''
  if (tab.value !== 'projects') creatingProject.value = false
})
async function changePassword() {
  passwordError.value = ''
  passwordUpdated.value = false
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = 'Les deux mots de passe ne correspondent pas.'
    return
  }
  try {
    await $fetch('/api/auth/password', { method: 'POST', body: { previous: currentPassword.value, proposed: newPassword.value } })
    passwordUpdated.value = true
    currentPassword.value = newPassword.value = confirmPassword.value = ''
  } catch (e: any) {
    passwordError.value = e?.data?.statusMessage ?? 'Modification du mot de passe impossible.'
  }
}
async function enrollTotp() { totp.value = await $fetch('/api/auth/totp/enroll', { method: 'POST' }) }
async function verifyTotp() {
  try { await $fetch('/api/auth/totp/verify', { method: 'POST', body: { code: totpCode.value } }); info.value = 'Double authentification activée.'; totp.value = null; await load() }
  catch (e: any) { error.value = e?.data?.statusMessage ?? 'Code incorrect.' }
}
async function disableTotp() { await $fetch('/api/auth/totp/disable', { method: 'POST' }); await load() }
const hasActivePaidSub = computed(() => !subInfo.value?.isOwner
  && ['maker', 'classe_pro'].includes(subInfo.value?.plan?.code)
  && ['actif', 'essai', 'impaye'].includes(subInfo.value?.subscription?.status ?? ''))
const isCurrentExact = (p: any) => p.code === subInfo.value?.plan?.code
  && (!hasActivePaidSub.value || period.value === (subInfo.value?.subscription?.billingPeriod ?? 'mensuel'))
const checkoutPlan = computed(() => tab.value === 'subscription' && !subInfo.value?.isOwner
  ? subInfo.value?.plans.find((p: any) => p.code === preselectedPlan.value)
  : undefined)
const currentPeriod = computed(() => subInfo.value?.subscription?.billingPeriod === 'annuel' ? 'annuel' : 'mensuel')
const price = (p: any, yearly: boolean) => yearly ? euros(p.priceYearlyCents) + ' / an' : euros(p.priceMonthlyCents) + ' / mois'
function selectOffer(code: string, billingPeriod = period.value) {
  return navigateTo({ path: dashboardTabPath('subscription'), query: { plan: code, periode: billingPeriod } })
}
function switchPeriod(billingPeriod: 'mensuel' | 'annuel') {
  if (checkoutPlan.value) return selectOffer(checkoutPlan.value.code, billingPeriod)
  period.value = billingPeriod
}
watch([tab, period, preselectedPlan], () => { pendingChange.value = null })
watch(promoCode, () => { promoInfo.value = promoError.value = '' })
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
    if (result.invoiceUrl) { await navigateTo(result.invoiceUrl, { external: true }); return }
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
async function openPortal() {
  try {
    const { url } = await $fetch<any>('/api/me/billing/portal', { method: 'POST' })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Portail indisponible.' }
}
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
</script>
<template>
  <!-- Dashboard : pas de lien « Éditeur » ni « Documentation » dans la
       navigation (demandes Nicolas 2026-12-18 ; Documentation reste
       dans le footer) et footer du site comme les autres pages. -->
  <SaasShell :user-meta="subInfo?.plan?.name" :user-email="session?.user?.email" title="Mon espace client" hide-documentation-link site-footer :title-suffix="session?.user?.titleSuffix ?? null" :initial-theme="interfaceThemeFor(profile.themePreference)" :subtitle="session ? `${session.user.displayName} · Plan ${session.plan?.name}${session.isOwner ? ' · propriétaire' : ''}` : 'Chargement…'" :display-name="session?.user.displayName">
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info" role="status">{{ info }}</p>
    <div :class="$style.layout">
      <div :class="$style.navigation" @keydown.esc="dismissMobileNav" @focusout="onMenuFocusOut">
        <button ref="menuButton" :class="$style.burgerButton" type="button" aria-controls="dashboard-navigation"
          :aria-label="mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'" :aria-expanded="mobileNavOpen"
          @click="mobileNavOpen = !mobileNavOpen">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path :d="mobileNavOpen ? 'M4 4l12 12M4 16L16 4' : 'M2 5h16M2 10h16M2 15h16'" />
          </svg>
        </button>
        <div v-if="mobileNavOpen" :class="$style.scrim" aria-hidden="true" @click="dismissMobileNav" />
        <nav id="dashboard-navigation" :class="[$style.side, mobileNavOpen && $style.navSheet]" aria-label="Sections de mon espace">
          <template v-for="[group, items] in visibleGroups" :key="group">
            <h4 :class="$style.sideGroup">{{ group }}</h4>
            <NuxtLink v-for="[key, label] in items" :key="key" :to="dashboardTabPath(key)" :class="$style.sideTab"
              :data-active="tab === key" :aria-current="tab === key ? 'page' : undefined" @click="closeMobileNav">{{ label }}</NuxtLink>
          </template>
          <!-- Le serveur contrôle aussi l'accès à /admin. -->
          <template v-if="session?.isOwner">
            <h4 :class="$style.sideGroup">Propriétaire</h4>
            <NuxtLink to="/admin" :class="$style.sideLink" @click="closeMobileNav">Administration</NuxtLink>
          </template>
        </nav>
      </div>
      <div :class="$style.content" data-dashboard-content>
        <DashboardSettingsSearch v-if="!checkoutPlan" :available-tabs="visibleGroups.flatMap(([, items]) => items.map(([key]) => key))"
          @navigate="navigateTab" />
        <template v-if="tab === 'overview' && overview">
          <div :class="$style.heading">
            <h2>Bonjour {{ greetingName }} 👋</h2>
            <span v-if="demoLabel" :class="$style.demoBadge">{{ demoLabel }}</span>
            <p>Votre espace personnel — uniquement vos projets, votre usage et votre compte.</p>
          </div>
          <div :class="[$style.actions, $style.quickActions]">
            <button type="button" :class="$style.primary" @click="startProject">+ Nouveau projet</button>
            <button type="button" :class="[$style.secondary, $style.importButton]" aria-label="Importer .ino / .hex" @click="importOpen = true">Importer <span>.ino</span><span>.hex</span></button>
          </div>
        </template>
        <template v-if="tab === 'subscription' && subInfo">
          <div :class="$style.heading">
            <h2>{{ checkoutPlan ? 'Choisir / changer d’offre' : 'Mon abonnement' }}</h2>
            <span v-if="demoLabel" :class="$style.demoBadge">{{ demoLabel }}</span>
            <p v-if="checkoutPlan">Choisissez votre offre et votre période de facturation. Vérifiez le montant avant de confirmer.</p>
            <p v-else>Votre plan, votre échéance, votre moyen de paiement et le parcours pour changer d’offre, sans quitter votre espace.</p>
          </div>
        </template>
        <section v-if="subInfo && (tab === 'overview' || (tab === 'subscription' && !checkoutPlan))" :class="[$style.panel, tab === 'overview' && $style.overviewPlan]">
          <div :class="$style.sectionTitle">
            <h3>{{ subInfo.plan.name }}<template v-if="hasActivePaidSub"> — {{ currentPeriod }}</template></h3>
            <p v-if="subInfo.isOwner">propriétaire, abonnement interne gratuit, sans limites</p>
            <p v-else>{{ price(subInfo.plan, currentPeriod === 'annuel') }} TTC
              <template v-if="subInfo.subscription?.currentPeriodEnd"> · période en cours jusqu’au {{ dateLabel(subInfo.subscription.currentPeriodEnd) }}</template>
            </p>
          </div>
          <div :class="$style.badges">
            <span :class="$style.planBadgeCurrent">Plan actuel</span>
            <span :class="subInfo.subscription?.status === 'impaye' ? $style.error : $style.success">{{ subInfo.subscription?.status ?? 'actif' }}</span>
          </div>
          <dl v-if="tab === 'subscription'" :class="$style.details">
            <div v-if="hasActivePaidSub"><dt>Facturation</dt><dd>{{ currentPeriod === 'annuel' ? 'Annuelle' : 'Mensuelle' }}</dd></div>
            <div v-if="subInfo.subscription?.currentPeriodEnd"><dt>Fin de la période en cours</dt><dd>{{ dateLabel(subInfo.subscription.currentPeriodEnd) }}</dd></div>
            <div v-if="subInfo.subscription?.trialEndsAt && subInfo.subscription.status === 'essai'"><dt>Fin de l’essai</dt><dd>{{ dateLabel(subInfo.subscription.trialEndsAt) }}</dd></div>
            <div v-if="overview?.user.createdAt"><dt>Membre depuis le</dt><dd>{{ dateLabel(overview.user.createdAt) }}</dd></div>
          </dl>
          <div :class="$style.actions">
            <button v-if="tab === 'overview'" type="button" :class="[$style.secondary, $style.managePlan]" @click="goTab('subscription')">Gérer mon abonnement</button>
            <button v-else-if="subInfo.isOwner" type="button" :class="$style.secondary" @click="goTab('classes')">Gérer ma classe</button>
            <button v-else type="button" :class="$style.secondary" :disabled="!subInfo.billingConfigured" @click="openPortal">Gérer mon abonnement (portail Stripe)</button>
            <button type="button" :class="$style.secondary" @click="goTab('invoices')">{{ tab === 'overview' ? 'Mes factures' : 'Historique des factures' }}</button>
          </div>
        </section>
        <template v-if="tab === 'overview' && overview">
          <section :class="$style.panel">
            <div :class="$style.sectionTitle">
              <h3>Projets récents</h3>
              <p>{{ projects.length ? 'Vos derniers projets cloud — reprenez là où vous étiez.' : 'Aucun projet cloud pour le moment.' }}</p>
            </div>
            <ul v-if="projects.length" :class="[$style.list, $style.overviewList]">
              <li v-for="p in projects.slice(0, 3)" :key="p.id">
                <div :class="$style.itemName">
                  <strong>{{ p.name }}</strong>
                  <span v-if="p.updatedAt">Modifié le {{ dateLabel(p.updatedAt) }}<template v-if="p.description"> · {{ p.description }}</template></span>
                </div>
                <span :class="$style.badge" :data-shared="p.visibility === 'partage_lecture'">{{ projectLabel(p) }}</span>
                <NuxtLink :class="$style.secondary" :to="{ path: '/editor/', query: { projet: p.id } }">Ouvrir</NuxtLink>
              </li>
            </ul>
            <button type="button" :class="[$style.linkBtn, $style.allProjects]" @click="goTab('projects')">Voir tous mes projets →</button>
          </section>
          <section :class="$style.panel">
            <div :class="$style.sectionTitle">
              <h3>Votre usage</h3>
              <p v-if="overview.subscription?.currentPeriodStart && overview.subscription.currentPeriodEnd">
                Période en cours · {{ dateLabel(overview.subscription.currentPeriodStart) }} → {{ dateLabel(overview.subscription.currentPeriodEnd) }}
              </p>
            </div>
            <div>
              <div :class="$style.gaugeHead"><strong>Projets cloud</strong><strong>{{ overview.projectCount }} / {{ overview.plan.maxCloudProjects ?? 'illimités' }}</strong></div>
              <div v-if="overview.plan.maxCloudProjects" :class="$style.gaugeBar" role="progressbar" aria-label="Projets cloud utilisés" :aria-valuenow="overview.projectCount" aria-valuemin="0" :aria-valuemax="overview.plan.maxCloudProjects"><i :style="{ width: Math.min(100, overview.projectCount / overview.plan.maxCloudProjects * 100) + '%' }" /></div>
            </div>
            <p v-if="overview.classProjectCount" :class="$style.muted">{{ overview.classProjectCount }} projet(s) de classe, hors quota personnel.</p>
            <p :class="$style.usageRow"><strong>Historique de versions</strong> <span>{{ overview.plan.maxHistoryVersions ? overview.plan.maxHistoryVersions + ' versions' : 'illimité' }}</span></p>
            <p :class="$style.usageRow"><strong>Sièges classe</strong> <span>{{ canManageClasses ? 'inclus dans Classe & Pro' : 'Non inclus dans ' + overview.plan.name }}</span></p>
          </section>
          <section v-if="activity.length" :class="$style.panel">
            <div :class="$style.sectionTitle"><h3>Activité récente</h3><p>Sur votre compte uniquement</p></div>
            <ul :class="[$style.list, $style.overviewList]">
              <li v-for="event in activity" :key="event.id">
                <div :class="$style.itemName"><strong>{{ event.label }}</strong><span>{{ dateLabel(event.date) }}</span></div>
              </li>
            </ul>
          </section>
          <!-- La participation par code est disponible quel que soit le plan. -->
          <ClassSessionCard :participation="classSession" :error="classSessionError" @join="joinClassSession" @leave="leaveClassSession" @open-voice="openVoiceWindow(classSession?.sessionId)" />
          <section :class="$style.panel">
            <div :class="$style.sectionTitle"><h3>Sécurité</h3><p>{{ overview.totpEnabled ? '2FA active' : '2FA inactive' }}</p></div>
            <button type="button" :class="$style.linkBtn" @click="goTab('security')">Gérer la sécurité →</button>
          </section>
        </template>
        <section v-else-if="tab === 'projects'" :class="$style.flatSection">
          <div :class="$style.heading">
            <h2>Mes projets</h2>
            <span v-if="demoLabel" :class="$style.demoBadge">{{ demoLabel }}</span>
            <p>{{ projects.length }} projet{{ projects.length > 1 ? 's' : '' }} cloud · sauvegarde automatique, historique {{ overview?.plan.maxHistoryVersions ? 'de ' + overview.plan.maxHistoryVersions + ' versions' : 'illimité' }} ({{ subInfo?.plan.name }})</p>
          </div>
          <p v-if="classSession?.status === 'active'" :class="$style.info" role="status">Session à plusieurs active ({{ classSession.className }}) : tout projet créé ici ou dans l'éditeur sera enregistré dans cette classe et visible par votre enseignant, sans consommer vos projets personnels.</p>
          <div :class="$style.projectTools">
            <label>
              <span>Recherche</span>
              <input v-model="projectQuery" type="search" aria-label="Rechercher dans mes projets" placeholder="Rechercher dans mes projets…" />
            </label>
            <button ref="newProjectButton" type="button" :class="$style.primary" aria-controls="new-project-form"
              :aria-expanded="creatingProject" @click="creatingProject ? cancelProject() : startProject()">+ Nouveau projet</button>
            <button type="button" :class="[$style.secondary, $style.importButton]" aria-label="Importer .ino / .hex" @click="importOpen = true">Importer <span>.ino</span><span>.hex</span></button>
          </div>
          <form v-show="creatingProject" id="new-project-form" :class="$style.actions" @submit.prevent="createProject()" @keydown.esc="cancelProject">
            <input ref="projectNameField" v-model="newProject" aria-label="Nom du nouveau projet" placeholder="Nom du nouveau projet" required maxlength="160" />
            <button :class="$style.primary">Créer</button>
            <button type="button" :class="$style.secondary" @click="cancelProject">Annuler</button>
          </form>
          <div v-if="visibleProjects.length" :class="$style.projects">
            <h3 :class="$style.mobileTitle">Tous mes projets</h3>
            <article v-for="p in visibleProjects" :key="p.id" :class="$style.project">
              <DashboardProjectPreview :blocks="p.blocks" />
              <h3>{{ p.name }}</h3>
              <span :class="$style.badge" :data-shared="p.visibility === 'partage_lecture'">{{ projectLabel(p) }}</span>
              <p :class="$style.muted"><template v-if="p.updatedAt">Modifié le {{ dateLabel(p.updatedAt) }}</template><template v-if="p.description"> · {{ p.description }}</template></p>
              <div :class="$style.actions">
                <NuxtLink :class="$style.primary" :to="{ path: '/editor/', query: { projet: p.id } }">Ouvrir</NuxtLink>
                <button type="button" :class="$style.secondary" @click="createProject(p)">Dupliquer</button>
                <button type="button" :class="$style.secondary" @click="removeProject(p.id)">Supprimer</button>
              </div>
            </article>
          </div>
          <p v-else :class="$style.muted">{{ projects.length ? 'Aucun de vos projets ne correspond à cette recherche.' : 'Aucun projet cloud pour le moment.' }}</p>
        </section>
        <section v-else-if="tab === 'classes'" :class="$style.flatSection">
          <div :class="$style.heading">
            <h2>Ma classe</h2>
            <span v-if="demoLabel" :class="$style.demoBadge">{{ demoLabel }}</span>
            <p>Gérez vos classes et les sessions de travail de vos élèves.</p>
          </div>
          <TeacherClassesPanel v-if="subInfo?.plan.classesEnabled" :classes="classes" :generated-codes="generatedCodes"
            @create="createClass" @rename="renameClass" @remove="removeClass" @generate="generateSessionCode" @toggle="toggleSession" @open-voice="(_classId, sessionId) => openVoiceWindow(sessionId)" />
          <p v-else>Ma classe est incluse dans le plan Classe &amp; Pro. <button type="button" :class="$style.linkBtn" @click="goTab('subscription')">Voir les offres</button></p>
        </section>
        <section v-else-if="tab === 'classProjects'" :class="$style.flatSection">
          <div :class="$style.heading"><h2>Projets par classe</h2><p>Consultez les projets de vos élèves par classe et par session.</p></div>
          <ClassProjectsPanel v-if="subInfo?.plan.classesEnabled" :groups="classProjectGroups" :consultation="consultation" @consult="consultClassProject" />
          <p v-else>Projets par classe est inclus dans le plan Classe &amp; Pro. <button type="button" :class="$style.linkBtn" @click="goTab('subscription')">Voir les offres</button></p>
        </section>
        <section v-else-if="tab === 'subscription' && subInfo" :class="$style.flatSection">
          <p v-if="!subInfo.isOwner && subInfo.subscription?.status === 'impaye'" :class="$style.error">Paiement en échec : régularisez via le portail Stripe pour conserver votre plan.</p>
          <div v-if="!checkoutPlan" :class="$style.sectionTitle">
            <h3>Changer de plan</h3>
            <p v-if="hasActivePaidSub">Changement immédiat avec prorata sur les jours restants, sans nouvel essai.</p>
          </div>
          <div :class="$style.period" role="group" aria-label="Périodicité">
            <button type="button" :aria-pressed="period === 'mensuel'" @click="switchPeriod('mensuel')">Mensuel</button>
            <button type="button" :aria-pressed="period === 'annuel'" @click="switchPeriod('annuel')">Annuel<template v-if="checkoutPlan?.priceMonthlyCents && checkoutPlan.priceYearlyCents < checkoutPlan.priceMonthlyCents * 12"> −{{ Math.round(100 * (1 - checkoutPlan.priceYearlyCents / (checkoutPlan.priceMonthlyCents * 12))) }} %</template></button>
          </div>
          <div :class="checkoutPlan ? $style.checkout : $style.flatSection">
            <div v-if="checkoutPlan" :class="$style.column">
              <section :class="$style.panel">
                <h3>Choix du plan</h3>
                <label v-for="p in subInfo.plans" :key="p.code" :class="$style.offer">
                  <input type="radio" name="plan" :value="p.code" :checked="checkoutPlan.code === p.code" @change="selectOffer(p.code)" />
                  <span :class="$style.itemName">
                    <strong>{{ p.name }}</strong>
                    <span>{{ planByCode(p.code).features[0] }}</span>
                  </span>
                  <strong>{{ p.priceMonthlyCents ? price(p, period === 'annuel') : '0 €' }}</strong>
                </label>
                <p v-if="checkoutPlan.priceMonthlyCents" :class="$style.muted">
                  {{ checkoutPlan.name }} · {{ price(checkoutPlan, false) }} TTC ou {{ price(checkoutPlan, true) }} TTC.
                </p>
              </section>
              <section v-if="checkoutPlan.priceMonthlyCents || hasActivePaidSub" :class="$style.panel">
                <h3>Paiement</h3>
                <p :class="$style.muted">Votre paiement est géré par Stripe. Aucune donnée bancaire n’est saisie dans cet espace.</p>
                <div v-if="!hasActivePaidSub" :class="$style.actions">
                  <input v-model="promoCode" placeholder="Code promo (optionnel)" aria-label="Code promo" />
                  <button type="button" :class="$style.secondary" @click="validatePromo">Vérifier le code</button>
                </div>
                <button v-else type="button" :class="$style.secondary" :disabled="!subInfo.billingConfigured" @click="openPortal">Gérer mon abonnement (portail Stripe)</button>
              </section>
            </div>
            <div v-else :class="$style.plans">
              <section v-for="p in subInfo.plans" :key="p.code" :class="$style.plan">
                <div v-if="p.priceMonthlyCents === 0 || subInfo.plan.code === p.code" :class="$style.badges">
                  <span v-if="p.priceMonthlyCents === 0" :class="$style.success">GRATUIT</span>
                  <span v-if="subInfo.plan.code === p.code" :class="$style.planBadgeCurrent">Plan actuel</span>
                </div>
                <h3>{{ p.name }}</h3>
                <strong :class="$style.big">{{ !p.priceMonthlyCents ? '0 €' : period === 'annuel' ? formatPrice(p.priceYearlyCents) + '/an' : formatPrice(p.priceMonthlyCents) + '/mois' }}</strong>
                <p :class="$style.muted">{{ planByCode(p.code).features.slice(0, 2).join(' · ') }}</p>
                <p v-if="p.code !== 'decouverte'" :class="$style.muted">{{ euros(p.priceMonthlyCents) }} TTC/mois · {{ euros(p.priceYearlyCents) }} TTC/an<template v-if="!hasActivePaidSub && subInfo.trialEligible"> · essai de {{ subInfo.trialDays }} jours (une seule fois)</template><template v-else-if="!subInfo.isOwner && !hasActivePaidSub && subInfo.trialDays > 0"> · essai unique déjà utilisé</template></p>
                <button v-if="subInfo.isOwner && p.code === 'classe_pro'" type="button" :class="$style.primary" disabled>Plan actuel — propriétaire</button>
                <button v-else-if="subInfo.isOwner" type="button" :class="$style.secondary" disabled>{{ p.code === 'decouverte' ? 'Gratuit' : 'Inclus' }}</button>
                <button v-else-if="p.code !== 'decouverte' && !isCurrentExact(p)" type="button" :class="$style.secondary" :disabled="!subInfo.billingConfigured || !acceptTerms" @click="subscribe(p.code)">{{ hasActivePaidSub ? (p.code === subInfo.plan.code ? 'Passer en ' + period : 'Changer pour ' + p.name) : 'Passer à ' + p.name }}</button>
                <button v-else type="button" :class="$style.secondary" disabled>{{ p.code === subInfo.plan.code ? 'Plan actuel' : 'Gratuit' }}</button>
              </section>
            </div>
            <section :class="$style.panel">
              <template v-if="checkoutPlan">
                <div :class="$style.sectionTitle"><h3>Résumé de la commande</h3><p>{{ checkoutPlan.name }} — {{ period }}</p></div>
                <dl :class="$style.details">
                  <div><dt>{{ checkoutPlan.name }}</dt><dd>{{ price(checkoutPlan, period === 'annuel') }} TTC</dd></div>
                  <div v-if="hasActivePaidSub && !isCurrentExact(checkoutPlan) && checkoutPlan.priceMonthlyCents">
                    <dt>Changement d’offre</dt><dd>Prorata, sans nouvel essai</dd>
                  </div>
                  <div v-else-if="!hasActivePaidSub && subInfo.trialEligible && checkoutPlan.priceMonthlyCents">
                    <dt>Essai unique</dt><dd>{{ subInfo.trialDays }} jours avant facturation</dd>
                  </div>
                </dl>
              </template>
              <div v-if="pendingChange" :class="$style.changeConfirm" role="alertdialog" aria-label="Confirmer le changement de plan">
                <p>{{ pendingChangeText }}</p>
                <div :class="$style.actions">
                  <button type="button" :class="$style.primary" :disabled="!acceptTerms" @click="confirmChange">Confirmer le changement</button>
                  <button type="button" :class="$style.secondary" @click="pendingChange = null">Annuler</button>
                </div>
              </div>
              <div v-if="!subInfo.isOwner && !hasActivePaidSub && !checkoutPlan" :class="$style.actions">
                <input v-model="promoCode" placeholder="Code promo (optionnel)" aria-label="Code promo" />
                <button type="button" :class="$style.secondary" @click="validatePromo">Vérifier le code</button>
              </div>
              <p v-if="promoInfo" :class="$style.info" role="status">{{ promoInfo }}</p>
              <p v-if="promoError" :class="$style.error" role="alert">{{ promoError }}</p>
              <label v-if="!subInfo.isOwner && (!checkoutPlan || (checkoutPlan.priceMonthlyCents && !isCurrentExact(checkoutPlan)))" :class="$style.terms">
                <input v-model="acceptTerms" type="checkbox" />
                <span>J'accepte les <NuxtLink to="/cgv" target="_blank" rel="noopener">conditions générales de vente et d'utilisation</NuxtLink><template v-if="cgvVersion"> (version {{ cgvVersion }})</template> et je demande l'exécution immédiate de l'abonnement en renonçant expressément à mon droit de rétractation pour ce contenu numérique (art. L221-28 du Code de la consommation).</span>
              </label>
              <p v-if="subInfo.isOwner" :class="$style.muted">Compte propriétaire : abonnement interne gratuit et sans limites — aucun paiement, aucune facture et aucun portail Stripe à gérer. Les tarifs ci-dessus sont ceux proposés à vos clients.</p>
              <p v-else-if="checkoutPlan && !checkoutPlan.priceMonthlyCents" :class="$style.muted">{{ hasActivePaidSub ? 'Pour revenir au plan gratuit, gérez votre abonnement depuis le portail Stripe.' : 'Cette offre est gratuite.' }}</p>
              <p v-else-if="checkoutPlan && isCurrentExact(checkoutPlan)" :class="$style.muted">Cette formule correspond à votre abonnement actuel.</p>
              <p v-else-if="!subInfo.billingConfigured" :class="$style.muted">Paiement Stripe non configuré sur ce serveur : aucun prélèvement n’est possible pour le moment.</p>
              <p v-else :class="$style.muted">Prix TTC. Paiement hébergé par Stripe (mode test pendant la bêta) : aucune carte ne transite par ArduinoBlock Studio. Un abonnement en cours conserve son prix jusqu’à un changement d’offre : changer de plan ou de période met à jour le même abonnement avec effet immédiat et prorata (upgrade facturé, downgrade crédité), sans second abonnement ni nouvel essai. Facture légale émise via Abby après chaque paiement.{{ subInfo.billingDevMode ? ' Mode développement local : paiement simulé.' : '' }}</p>
              <template v-if="checkoutPlan">
                <NuxtLink v-if="!checkoutPlan.priceMonthlyCents || isCurrentExact(checkoutPlan)"
                  :class="$style.secondary" :to="dashboardTabPath('subscription')">Retour à mon abonnement</NuxtLink>
                <button v-else-if="!pendingChange" type="button" :class="$style.primary"
                  :disabled="!subInfo.billingConfigured || !acceptTerms" @click="subscribe(checkoutPlan.code)">
                  {{ hasActivePaidSub ? (checkoutPlan.code === subInfo.plan.code ? 'Passer en ' + period : 'Changer pour ' + checkoutPlan.name) : 'Passer à ' + checkoutPlan.name }}
                </button>
              </template>
            </section>
          </div>
        </section>
        <template v-if="tab === 'invoices' || (tab === 'subscription' && subInfo && !checkoutPlan && invoices.length)">
          <div v-if="tab === 'invoices'" :class="$style.heading">
            <h2>Factures</h2>
            <span v-if="demoLabel" :class="$style.demoBadge">{{ demoLabel }}</span>
            <p>Retrouvez vos factures et vos avoirs, et téléchargez-les au format PDF.</p>
          </div>
          <section :class="$style.panel">
            <div :class="$style.sectionTitle">
              <h3>{{ tab === 'invoices' ? 'Historique des factures' : 'Factures récentes' }}</h3>
              <p v-if="tab === 'subscription'">Détail complet et PDF dans la vue « Factures »</p>
            </div>
            <ul v-if="invoices.length" :class="[$style.list, $style.overviewList, $style.invoiceList]">
              <li v-for="i in tab === 'invoices' ? invoices : invoices.slice(0, 3)" :key="i.id">
                <div :class="$style.itemName"><strong>{{ i.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ i.id }}</strong>
                  <span v-if="i.issuedAt || i.createdAt">{{ dateLabel(i.issuedAt ?? i.createdAt) }}</span>
                </div>
                <span :class="i.paidAt ? $style.success : $style.badge">{{ i.paidAt ? 'Payée' : i.status }}</span>
                <strong>{{ euros(i.amountCents) }}</strong>
                <template v-if="tab === 'invoices'">
                  <a v-if="i.abbyInvoiceId" :class="$style.secondary" :href="'/api/me/invoices/' + i.id + '/pdf'">PDF</a>
                  <span v-else :class="$style.muted">Facture en cours d’émission</span>
                </template>
              </li>
            </ul>
            <p v-else :class="$style.muted">Aucune facture pour le moment.</p>
            <button v-if="tab === 'subscription'" type="button" :class="$style.secondary" @click="goTab('invoices')">Toutes mes factures →</button>
          </section>
        </template>
        <section v-if="tab === 'profile' || tab === 'invoices'" :class="$style.flatSection">
          <div v-if="tab === 'profile'" :class="$style.heading">
            <h2>Mon profil</h2>
            <p>Les informations de votre compte et vos coordonnées de facturation.</p>
          </div>
          <form :class="[$style.panel, tab === 'profile' ? $style.profile : $style.invoiceDetails]" @submit.prevent="saveProfile">
            <div v-if="tab === 'profile'" :class="$style.identity">
              <span :class="$style.initials" aria-hidden="true">{{ identityInitials }}</span>
              <div :class="$style.itemName">
                <strong>{{ overview?.user.displayName }}</strong>
                <span><template v-if="overview?.user.createdAt">Membre depuis le {{ dateLabel(overview.user.createdAt) }} · </template><span :class="$style.badge">{{ subInfo?.plan.name }}</span></span>
              </div>
            </div>
            <h3 v-else>Informations de facturation</h3>
            <div :class="$style.profileFields">
              <fieldset v-if="tab === 'profile'" :class="$style.fields">
                <legend>Identité</legend>
                <label>Nom affiché<input v-model="profile.displayName" /></label>
                <label>Email<input :value="profile.email" disabled /></label>
              </fieldset>
              <fieldset :class="$style.fields">
                <legend>Facturation</legend>
                <label>Nom facturé<input v-model="profile.billingName" placeholder="Nom ou raison sociale sur vos factures" /></label>
                <label>TVA intracommunautaire<input v-model="profile.billingVatNumber" /></label>
              </fieldset>
              <fieldset :class="$style.fields">
                <legend>Adresse</legend>
                <label>Adresse de facturation<input v-model="profile.billingAddress" /></label>
                <label v-if="tab === 'invoices'">Email du compte<input :value="profile.email" disabled /></label>
              </fieldset>
              <div :class="$style.actions">
                <button :class="$style.primary">{{ tab === 'profile' ? 'Enregistrer mon profil' : 'Enregistrer' }}</button>
                <p :class="$style.muted">Laissez le nom facturé vide pour utiliser votre nom affiché.</p>
              </div>
            </div>
          </form>
        </section>
        <section v-else-if="tab === 'security'" :class="$style.flatSection">
          <div :class="$style.heading"><h2>Sécurité de mon compte</h2><p>Mot de passe, double authentification et données personnelles.</p></div>
          <form :class="$style.panel" @submit.prevent="changePassword">
            <h3>Mot de passe</h3>
            <div :class="[$style.fields, $style.passwordFields]">
              <label>Mot de passe actuel<input v-model="currentPassword" autocomplete="current-password" type="password" required /></label>
              <label>Nouveau mot de passe<input v-model="newPassword" autocomplete="new-password" type="password" required /></label>
              <label>Confirmer<input v-model="confirmPassword" autocomplete="new-password" type="password" aria-label="Confirmer le mot de passe" required /></label>
            </div>
            <button :class="$style.primary">Changer mon mot de passe</button>
            <p v-if="passwordError" role="alert" :class="$style.error">{{ passwordError }}</p>
            <p v-if="passwordUpdated" role="status" :class="$style.info">Mot de passe modifié.</p>
          </form>
          <section :class="$style.panel">
            <div :class="$style.sectionTitle">
              <h3>Double authentification (TOTP)</h3>
              <p>Un code à six chiffres, généré par votre application d’authentification, protège votre connexion.</p>
            </div>
            <span :class="session?.totpEnabled ? $style.success : $style.badge">{{ session?.totpEnabled ? 'Activée' : 'Non activée' }}</span>
            <template v-if="!session?.totpEnabled">
              <button v-if="!totp" type="button" :class="$style.primary" @click="enrollTotp">Activer la double authentification</button>
              <form v-else :class="$style.column" @submit.prevent="verifyTotp">
                <img :src="totp.qrDataUrl" alt="QR code d’enrôlement TOTP" width="220" height="220" />
                <p>Scannez avec votre application d’authentification, ou saisissez la clé <code>{{ totp.secret }}</code></p>
                <label>Code à 6 chiffres<input v-model="totpCode" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required /></label>
                <button :class="$style.primary">Confirmer</button>
              </form>
            </template>
            <p v-else-if="session.adminRole || session.isOwner" :class="$style.muted">La double authentification est obligatoire pour les administrateurs.</p>
            <button v-else type="button" :class="$style.secondary" @click="disableTotp">Désactiver la double authentification</button>
          </section>
          <section :class="$style.panel">
            <div :class="$style.sectionTitle"><h3>Mes données</h3><p>Export de vos données personnelles au format JSON.</p></div>
            <a :class="$style.secondary" href="/api/me/export">Exporter mes données</a>
          </section>
          <section :class="[$style.panel, $style.removal]">
            <div :class="$style.sectionTitle"><h3>Supprimer mon compte</h3><p>Le support traite les demandes de suppression de compte pendant la bêta.</p></div>
            <button type="button" :class="$style.secondary" @click="goTab('help')">Contacter le support</button>
          </section>
        </section>
        <template v-else-if="tab === 'preferences'">
          <div :class="$style.heading">
            <h2>Préférences</h2>
            <p :class="$style.muted">Personnalisez l'apparence de votre espace et la recherche par IA locale de ce navigateur.</p>
          </div>
          <form :class="$style.flatSection" @submit.prevent="saveProfile">
            <ThemePreferenceCards v-model="profile.themePreference" />
            <!-- Suffixe du titre (SPEC-91, Classe & Pro / propriétaire) :
                 section autonome. Vide = aucun
                 suffixe, header sans tiret. -->
            <section :class="$style.panel">
              <h3>Titre personnalisé</h3>
              <label>Suffixe du titre
                <input v-model="profile.titleSuffix" data-title-suffix-input
                  :maxlength="TITLE_SUFFIX_MAX_LENGTH" :disabled="!canTitleSuffix"
                  placeholder="Ex. ICARE (laissez vide pour aucun suffixe)" />
              </label>
              <p v-if="canTitleSuffix" :class="$style.muted" data-title-suffix-preview>
                Aperçu : header « {{ brandHeaderLine(titleSuffixPreview) }} »<template v-if="!titleSuffixPreview"> (aucun tiret sans suffixe)</template>,
                footer « {{ brandFooterTitle(titleSuffixPreview) }} ».
                {{ TITLE_SUFFIX_MAX_LENGTH }} caractères maximum, lettres, chiffres, espaces, tirets, apostrophes, &amp;, . et +.
                Effacez le champ et enregistrez pour revenir à l’affichage par défaut.
              </p>
              <p v-else :class="$style.muted">
                Le suffixe personnalisé du titre (ex. « Arduino Block - ICARE » dans le header)
                est inclus dans le plan Classe &amp; Pro.
                <button type="button" :class="$style.linkBtn" @click="goTab('subscription')">Voir les offres</button>
              </p>
            </section>
            <button :class="$style.primary">Enregistrer</button>
          </form>
          <LocalAiSearchPreference />
        </template>
        <template v-else-if="tab === 'help'">
          <HelpSupportPanel @navigate="navigateTab" />
        </template>
      </div>
    </div>
    <!-- Page enfant de l’onglet (/dashboard/<onglet>) : le contenu est
         rendu par cette page parente selon l’URL, l’enfant ne fait que
         matérialiser la route distincte de chaque onglet. -->
    <NuxtPage />
    <ImportSketchModal v-if="importOpen" :can-import="canImportSketch" :plan-name="session?.plan?.name" @close="importOpen = false" @imported="onSketchImported" />
    <nav :class="$style.bottomBar" aria-label="Sections principales">
      <NuxtLink v-for="key in mobileShortcuts" :key="key" :to="dashboardTabPath(key)"
        :aria-current="tab === key ? 'page' : undefined" @click="closeMobileNav">
        <span aria-hidden="true">{{ shortcutIcons[key] }}</span>{{ dashboardTabLabel(key) }}
      </NuxtLink>
    </nav>
  </SaasShell>
</template>
<style module>
.layout {
  --dash-gap: 24px;
  --dash-padding: 28px;
  --dash-space: 16px;
  --dash-border: light-dark(#cbd5e1, #2c3d59);
  --dash-tint: light-dark(#e0f2f2, #0f3a3d);
  --dash-link: light-dark(#00737a, #5eead4);
  display: grid;
  grid-template-columns: 264px minmax(0, 1fr);
  align-items: start;
  color: var(--abs-text);
  font-size: 14px;
  line-height: 1.4;
}
.navigation, .flatSection { display: contents; }
.bottomBar, .burgerButton, .scrim, .mobileTitle { display: none; }
.side {
  display: grid;
  align-content: start;
  gap: 6px;
  padding: 28px 20px;
  background: var(--abs-sidebar-client);
}
.sideGroup { color: var(--abs-muted); text-transform: uppercase; font-size: 11px; font-weight: 700; }
.sideGroup:not(:first-child) { margin-top: 16px; }
.sideTab, .sideLink {
  border-radius: var(--abs-radius-sm);
  padding: 10px 14px;
  color: light-dark(#475569, #cbd5e1);
  font-weight: 500;
  text-decoration: none;
}
.sideTab:hover, .sideLink:hover { background: var(--abs-line); }
.sideTab[aria-current="page"] { color: white; background: var(--abs-brand-strong); font-weight: 600; }
.content, .column, .panel, .project {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--dash-gap);
  align-content: start;
}
.content { padding: 40px; }
.content :where(input:not([type="checkbox"], [type="radio"]), select, textarea) {
  width: 100%;
  min-width: 0;
  height: 44px;
  border-radius: var(--abs-radius-sm);
  border: 1px solid var(--dash-border);
  padding: 11px 14px;
  color: var(--abs-text);
  background: var(--abs-surface);
  font: 400 14px/1.4 var(--abs-font);
}
.content :where(input, textarea)::placeholder { color: var(--abs-muted); opacity: 1; }
.content :where(input[type="checkbox"], input[type="radio"]) { accent-color: var(--abs-brand); }
.content :where(button, select, input[type="checkbox"], input[type="radio"]) { cursor: pointer; }
.content :where(button, input):disabled { cursor: default; opacity: .7; }
.layout :focus-visible, .bottomBar a:focus-visible { outline: 3px solid var(--abs-brand); outline-offset: 3px; }
.heading { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
.heading p { flex: 1 0 100%; line-height: 20px; }
.heading h2 { font-size: 30px; font-weight: 800; line-height: 42px; letter-spacing: normal; }
.heading p, .muted, .sectionTitle p, .itemName > span { color: var(--abs-muted); }
.muted, .sectionTitle p, .itemName > span { font-size: 13px; }
.content :where(h3) { font-size: 17px; font-weight: 700; }
.sectionTitle, .itemName { display: grid; gap: 2px; }
.itemName { flex: 1; min-width: 0; gap: 4px; }
.itemName strong { font-weight: 600; }
.panel, .project, .plan {
  border: 1px solid var(--abs-line);
  border-radius: var(--abs-radius);
  background: var(--abs-surface);
  gap: var(--dash-space);
  padding: var(--dash-padding);
}
.actions, .identity, .badges, .usageRow, .gaugeHead {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.badges, .project .actions { gap: 8px; }
.quickActions { align-items: center; }
.quickActions .primary, .importButton { min-width: 157px; }
.importButton { gap: 6px; padding-inline: 10px; white-space: nowrap; }
.importButton span { color: var(--dash-link); font-size: 12px; font-weight: 700; }
.actions > input { flex: 1 1 170px; }
.primary, .secondary, .linkBtn {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  justify-self: start;
  font: 600 14px/1.4 var(--abs-font);
  text-align: center;
  text-decoration: none;
  border-radius: var(--abs-radius-sm);
  padding: 11px 20px;
  color: var(--abs-text);
  background: transparent;
  border: 1px solid var(--dash-border);
}
.primary { background: var(--abs-brand-strong); color: white; border: 0; }
.linkBtn { color: var(--dash-link); border: 0; padding: 8px 0; }
.primary:hover:enabled, a.primary:hover { background: #00737a; }
.secondary:hover:enabled, a.secondary:hover { border-color: var(--abs-brand); }
.linkBtn:hover { text-decoration: underline; }
.demoBadge, .badge, .planBadgeCurrent, .success {
  display: inline-block;
  justify-self: start;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  color: var(--dash-link);
  background: var(--dash-tint);
  border-radius: 999px;
}
.demoBadge { line-height: 15px; background: var(--abs-line); color: light-dark(#475569, #cbd5e1); }
.badge[data-shared="true"] { background: light-dark(#e0f2fe, #0c3958); color: light-dark(#0369a1, #7dd3fc); }
.success { background: var(--abs-success-bg); color: light-dark(#15803d, #86efac); text-transform: capitalize; }
.list { list-style: none; padding: 0; margin: 0; }
.list li { display: flex; align-items: center; gap: 16px; padding: 14px 0; }
.list li + li { border-top: 1px solid var(--abs-line); }
.list .secondary, .project :is(.primary, .secondary) { padding: 8px 16px; }
@media (min-width: 761px) {
  .managePlan { background: var(--abs-brand-strong); color: white; border: 0; }
  .managePlan:hover:enabled { background: #00737a; }
  .allProjects { border: 1px solid var(--dash-border); color: var(--abs-text); padding: 11px 20px; }
  .allProjects:hover { border-color: var(--abs-brand); text-decoration: none; }
  .overviewList .itemName { gap: 2px; }
  .overviewList li + li { padding-top: calc(14px + var(--dash-space)); }
  .overviewList li:not(:last-child) { padding-bottom: calc(14px + var(--dash-space)); }
}
.gaugeHead, .usageRow { justify-content: space-between; font-size: 13px; }
.gaugeHead strong:last-child, .usageRow span { color: var(--abs-muted); font-weight: 400; }
.gaugeBar { margin-top: 8px; height: 10px; background: var(--abs-line); border-radius: 999px; overflow: hidden; }
.gaugeBar i { display: block; height: 100%; background: var(--abs-brand); border-radius: inherit; }
.projectTools { display: grid; grid-template-columns: minmax(0, 1fr) 157px 157px; gap: 12px; align-items: center; }
.projectTools button { justify-self: stretch; }
.projectTools label { display: grid; gap: 6px; line-height: 17px; font-size: 12px; color: var(--abs-muted); font-weight: 600; }
.projectTools label span { visibility: hidden; }
.projects, .plans, .checkout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.projects { grid-template-columns: repeat(2, minmax(0, 532px)); align-items: start; }
.project { grid-template-columns: minmax(0, 1fr) auto; padding: 24px; gap: 12px; }
.project > :is(div, p) { grid-column: 1/-1; }
.project .muted { font-size: 12px; }
.project .badge { max-width: 180px; }
.project h3, .project .badge, .itemName, .heading, .identity { overflow-wrap: anywhere; }
.project h3 { font-size: 16px; }
.identity { gap: 16px; }
.profileFields { display: grid; gap: var(--dash-space); }
.invoiceDetails .fields legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.invoiceDetails .actions p { font-size: 12px; }
.removal { border-color: light-dark(#fecaca, #7f1d1d); background: light-dark(#fff7f7, #32181f); }
.removal .secondary { border-color: light-dark(#dc2626, #fca5a5); color: light-dark(#b91c1c, #fca5a5); }
.initials { padding: 0 12px; border-radius: 999px; background: var(--abs-brand-strong); color: white; font-size: 22px; font-weight: 700; }
.identity strong { font-size: 20px; font-weight: 700; }
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; border: 0; padding: 0; margin: 0; min-width: 0; }
.passwordFields { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.fields legend { margin-bottom: 6px; font-weight: 700; }
.fields label, .column > label { display: grid; gap: 6px; color: light-dark(#475569, #cbd5e1); font-size: 13px; font-weight: 500; }
.fields label:only-of-type { grid-column: 1/-1; }
.details > div { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 12px 4px; font-size: 13px; border-top: 1px solid var(--abs-line); }
.details > div:last-child { border-bottom: 1px solid var(--abs-line); }
.details dt { color: var(--abs-muted); }
.details dd { margin: 0; }
.period { display: flex; padding: 4px; border-radius: 999px; background: var(--abs-line); justify-self: start; }
.period button { border-radius: 999px; background: transparent; padding: 9px 22px; border: 0; font: 600 14px/1.4 var(--abs-font); color: var(--abs-muted); }
.period button[aria-pressed="true"] { color: var(--abs-surface); background: var(--abs-text); }
.plans { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.plan { display: flex; flex-direction: column; padding: 20px; min-height: 300px; gap: 12px; }
.plan h3 { font-size: 19px; }
.plan button { width: 100%; margin-top: auto; }
.big { font-size: 26px; font-weight: 800; }
.plan:first-child .big { color: light-dark(#15803d, #86efac); }
.checkout { grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); align-items: start; gap: var(--dash-gap); }
.offer { display: flex; align-items: center; padding: 16px; gap: 12px; cursor: pointer; border: 2px solid transparent; border-radius: 12px; }
.offer:has(input:checked) { border-color: var(--abs-teal); background: light-dark(#ecfeff, #0f3a3d); }
.offer input { width: 20px; height: 20px; }
.offer strong { font-size: 16px; font-weight: 700; }
.checkout .details dd { text-align: end; font-weight: 600; }
.checkout > .panel > button { justify-self: stretch; }
.terms { display: flex; gap: 10px; align-items: start; font-size: 13px; }
.terms input { width: 18px; height: 18px; flex-shrink: 0; }
.terms a { color: var(--dash-link); }
.changeConfirm { display: grid; gap: 16px; }
.error, .info { padding: 12px 16px; font-size: 14px; }
.error { color: light-dark(#b91c1c, #fca5a5); background: var(--abs-danger-bg); }
.info { color: var(--abs-accent-soft); background: var(--abs-accent-bg); }
@media (max-width: 1210px) {
  .content { padding: 28px; }
  .layout { grid-template-columns: 228px minmax(0, 1fr); --dash-padding: 20px; }
  .side { padding-inline: 12px; }
  .checkout { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
}
@media (max-width: 1060px) {
  .plans { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .projectTools { grid-template-columns: minmax(0, 1fr) auto auto; }
  .projectTools button { padding-inline: 10px; }
  .projects, .checkout { grid-template-columns: minmax(0, 1fr); }
  .plan { min-height: auto; }
}
@media (max-width: 760px) {
  .layout { grid-template-columns: minmax(0, 1fr); padding: 16px; --dash-gap: 14px; --dash-padding: 16px; --dash-space: 12px; }
  .content { padding: 0; }
  .heading { flex-direction: column; align-items: start; gap: 4px; }
  .heading p { flex: auto; }
  .demoBadge { order: -1; padding-inline: 9px; color: var(--dash-link); background: var(--dash-tint); }
  .heading h2 { font-size: 24px; line-height: 34px; }
  .heading p { font-size: 13px; line-height: 18px; }
  .actions { gap: 10px; align-items: stretch; }
  .primary, .secondary { min-height: 46px; border-radius: 12px; padding: 11px 10px; font-size: 13px; }
  .actions > :is(.primary, .secondary) { flex: 1 1 132px; }
  .panel > :is(.primary, .secondary, .linkBtn), .content > form > .primary { justify-self: stretch; }
  .list li { flex-wrap: wrap; gap: 8px; padding: 12px 0; }
  .list li .itemName { flex: 1 0 100%; }
  .list .secondary { min-height: 40px; }
  .fields, .plans { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .offer { padding: 10px; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px 12px; }
  .offer > strong { grid-column: 2; }
  .panel .offer strong { font-size: 14px; }
  .quickActions { align-items: start; }
  .quickActions .primary, .importButton { min-width: 0; }
  .quickActions button, .projectTools button { line-height: 20px; font-size: 14px; padding-block: 13px; }
  .projectTools { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 10px; align-items: start; }
  .projectTools label { grid-column: 1/-1; }
  .projectTools label span { visibility: visible; }
  .overviewPlan { grid-template-columns: minmax(0, 1fr) auto; gap: 0 8px; align-items: center; }
  .overviewPlan .sectionTitle, .overviewPlan .badges { display: contents; }
  .overviewPlan .sectionTitle h3 { font-size: 16px; }
  .overviewPlan .badges > :last-child { grid-column: 2; grid-row: 1; }
  .overviewPlan .sectionTitle p { grid-column: 1/-1; margin: 2px 0 12px; }
  .overviewPlan .planBadgeCurrent { grid-column: 1/-1; color: var(--abs-text); background: none; font-size: 14px; padding: 0; }
  .overviewPlan .actions { grid-column: 1/-1; align-items: center; gap: 4px; margin-top: 6px; }
  .overviewPlan .actions .secondary { flex: none; color: var(--abs-muted); font-weight: 400; border: 0; padding: 0; min-height: 0; border-radius: 0; }
  .overviewPlan .actions .secondary:hover { text-decoration: underline; }
  .overviewPlan .actions .secondary + .secondary::before { content: '·'; margin-right: 4px; }
  .gaugeHead strong:last-child, .usageRow span { color: var(--abs-text); font-weight: 700; }
  .usageRow { padding-top: 12px; border-top: 1px solid var(--abs-line); }
  .overviewList li { gap: 6px 8px; }
  .overviewList .itemName { gap: 6px; }
  .overviewList .secondary { min-height: 48px; font-size: 14px; }
  .overviewList li:first-child { padding-top: 0; }
  .overviewList li:last-child { padding-bottom: 0; }
  .allProjects { padding-block: 13px; }
  .profile { display: contents; }
  .profile .identity, .profileFields { padding: var(--dash-padding); background: var(--abs-surface); border: 1px solid var(--abs-line); border-radius: var(--abs-radius); }
  .profile .identity { flex-direction: column-reverse; gap: var(--dash-space); align-items: start; }
  .identity strong { font-size: 16px; }
  .profileFields .actions { flex-direction: column-reverse; }
  .profileFields .actions .primary { flex: auto; }
  .invoiceList li .itemName { flex: 1 1 100%; }
  .invoiceList li > strong { margin-inline-start: auto; }
  .invoiceList li > .muted { width: 100%; }
  .mobileTitle { display: block; }
  .projects { gap: 0; border: 1px solid var(--abs-line); background: var(--abs-surface); padding: 16px; border-radius: var(--abs-radius); }
  .project { grid-template-columns: minmax(0, 1fr); padding: 12px 0; border: 0; border-radius: 0; gap: 6px; }
  .project h3 { font-size: 14px; font-weight: 600; }
  .project .muted { grid-row: 2; font-size: 13px; }
  .project .badge { max-width: 100%; }
  .project:last-child { padding-bottom: 0; }
  .mobileTitle { font-size: 16px; }
  .projects .project .actions { gap: 8px; }
  .project + .project { border-top: 1px solid var(--abs-line); }
  .project > div:first-child { display: none; }
  .project .actions :is(.primary, .secondary) { padding: 6px 10px; flex: none; border: 0; font-size: 12px; border-radius: 999px; min-height: 29px; }
  .project .primary { background: var(--dash-tint); color: var(--dash-link); }
  .project .secondary { background: var(--abs-sidebar-client); color: var(--abs-muted); font-weight: 500; }
  .side { display: none; }
  .burgerButton {
    position: fixed;
    top: 4px;
    right: 4px;
    z-index: 62;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    border: 0;
    background: var(--abs-surface);
    color: var(--abs-text);
  }
  .scrim { display: block; position: fixed; inset: 0; z-index: 60; background: rgba(15, 23, 42, .34); }
  .navSheet {
    position: fixed;
    inset: 64px 14px auto auto;
    width: min(356px, 100vw - 28px);
    z-index: 61;
    display: grid;
    gap: 4px;
    min-height: 0;
    max-height: calc(100dvh - 78px - env(safe-area-inset-bottom));
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px;
    border: 1px solid var(--abs-line);
    border-radius: 16px;
    background: var(--abs-surface);
    box-shadow: var(--abs-shadow);
  }
  .navSheet .sideGroup { margin: 8px 10px 4px; }
  .bottomBar {
    position: fixed;
    inset: auto 0 0;
    z-index: 59;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    background: var(--abs-surface);
    border-top: 1px solid var(--abs-line);
    padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
  }

  .bottomBar { gap: 4px; }
  .bottomBar a {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 50px;
    text-align: center;
    font-size: 10px;
    line-height: 1.4;
    font-weight: 500;
    color: var(--abs-muted);
    text-decoration: none;
    border-radius: 12px;
    padding: 6px 2px;
  }
  .bottomBar a span { font-size: 16px; line-height: 22px; }
  .bottomBar a[aria-current="page"] { color: var(--abs-accent-soft); background: light-dark(#e0f2f2, #0f3a3d); font-weight: 700; }
}
@media (max-width: 359px) {
  .projectTools button, .quickActions button { font-size: 12px; padding-inline: 4px; }
  .project .actions :is(.primary, .secondary) { padding-inline: 7px; }
}
@media (max-width: 379px) {
  .bottomBar a { font-size: 9px; padding-inline: 0; }
}
</style>
