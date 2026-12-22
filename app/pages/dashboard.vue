<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { planAllowsClasses } from '#shared/saas/plans'
import { authPathWithRedirect } from '#shared/saas/authRedirect'
import { dashboardTabKeyFromLegacyOnglet, dashboardTabKeyFromSlug, dashboardTabLabel, dashboardTabPath } from '#shared/saas/dashboardTabs'
import { interfaceThemeFor, normalizeThemePreference, THEME_CHANGE_EVENT, THEME_STORAGE_KEY } from '#shared/saas/themePreference'
import { profileFormValues } from '#shared/saas/profile'
import { brandFooterTitle, brandHeaderLine, normalizeTitleSuffix, planAllowsTitleSuffix, validateTitleSuffix, TITLE_SUFFIX_MAX_LENGTH } from '#shared/saas/titleSuffix'
import { setBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
const mobileNavOpen = ref(false)
function toggleMobileNav() { mobileNavOpen.value = !mobileNavOpen.value }
function closeMobileNav() { mobileNavOpen.value = false }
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
  profile.value = { ...profileFormValues(data.overview.user), themePreference: normalizeThemePreference(data.overview.user.themePreference) }
  projects.value = data.projects
  invoices.value = data.invoices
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
async function createProject() {
  try {
    const result = await $fetch<any>('/api/me/projects', { method: 'POST', body: { name: newProject.value } })
    newProject.value = ''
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
    <p v-if="info" :class="$style.info">{{ info }}</p>
    <div :class="$style.layout">
      <nav :class="$style.side" aria-label="Sections de mon espace">
        <template v-for="[group, items] in visibleGroups" :key="group">
          <h4 :class="$style.sideGroup">{{ group }}</h4>
          <NuxtLink v-for="[key, label] in items" :key="key" :to="dashboardTabPath(key)" :class="$style.sideTab" :data-active="tab === key" :aria-current="tab === key ? 'page' : undefined">{{ label }}</NuxtLink>
        </template>
        <!-- Lien Administration réservé au propriétaire uniquement
             (session.isOwner renvoyé par /api/auth/session) : invisible
             pour support, finance, super admin non-propriétaire et client.
             L'accès /admin reste vérifié côté serveur. -->
        <template v-if="session?.isOwner">
          <h4 :class="$style.sideGroup">Propriétaire</h4>
          <NuxtLink to="/admin" :class="$style.sideLink">Administration</NuxtLink>
        </template>
      </nav>
      <div :class="$style.content">
        <DashboardSettingsSearch :available-tabs="visibleGroups.flatMap(([, items]) => items.map(([key]) => key))"
          @navigate="navigateTab" />
        <template v-if="tab === 'overview' && overview">
          <div>
            <h2 :class="$style.hello">Bonjour {{ overview.user.displayName }} 👋</h2>
            <p :class="$style.muted">Votre espace personnel — uniquement vos projets, votre usage et votre compte.</p>
            <div :class="$style.inline" style="margin-top:16px">
              <button type="button" :class="$style.primary" @click="goTab('projects')">+ Nouveau projet</button>
              <button type="button" :class="$style.ghostBtn" @click="importOpen = true"><span aria-hidden="true">📄</span> Importer .ino / .hex</button><NuxtLink to="/editeur/cablage">Éditeur de câblage</NuxtLink><NuxtLink to="/editeur/cablage">Éditeur de câblage</NuxtLink>
              <!-- Boutons « Éditeur de câblage » et « Ouvrir l’éditeur »
                   retirés de la Vue d’ensemble (demande Nicolas
                   2026-12-18 ; la home, elle, garde ses boutons câblage). -->
            </div><SaasCard title="Votre plan"><p>{{ subInfo?.plan?.name }} — mensuel</p><p>Plan actuel · Actif</p><button type="button" @click="goTab('subscription')">Gérer mon abonnement</button> <button type="button" @click="goTab('invoices')">Mes factures</button></SaasCard><SaasCard title="Votre plan"><p>{{ subInfo?.plan?.name }} — mensuel</p><p>Plan actuel · Actif</p><button type="button" @click="goTab('subscription')">Gérer mon abonnement</button> <button type="button" @click="goTab('invoices')">Mes factures</button></SaasCard>
          </div>
          <div :class="$style.grid">
            <SaasCard title="Plan actuel"><p :class="$style.big">{{ overview.plan.name }}</p><p>{{ overview.isOwner ? 'propriétaire · interne gratuit · sans limites' : (overview.subscription?.status ?? 'actif') }}</p></SaasCard>
            <SaasCard title="Projets cloud"><p :class="$style.big">{{ overview.projectCount }}</p><p>{{ overview.plan.maxCloudProjects ? `sur ${overview.plan.maxCloudProjects}` : 'illimités' }}</p></SaasCard>
            <SaasCard title="Sécurité"><p :class="$style.big">{{ overview.totpEnabled ? '2FA active' : '2FA inactive' }}</p><button type="button" :class="$style.linkBtn" @click="goTab('security')">Gérer</button></SaasCard>
          </div>
          <!-- Rejoindre une session par code : visible quel que soit le
               plan (Découverte, Maker, Classe & Pro, propriétaire) —
               décision Nicolas 2026-12-18. Seuls « Ma classe » et
               « Projets par classe » restent réservés à Classe & Pro. -->
          <ClassSessionCard :participation="classSession" :error="classSessionError" @join="joinClassSession" @leave="leaveClassSession" @open-voice="openVoiceWindow(classSession?.sessionId)" />
          <SaasCard title="Projets récents">
            <ul :class="$style.list"><li v-for="p in overview.projects" :key="p.id"><strong>{{ p.name }}</strong><span v-if="p.classId">Classe : {{ p.className }}</span><span v-else>{{ p.description }}</span><NuxtLink to="/editor/">Ouvrir</NuxtLink></li></ul>
            <p v-if="!overview.projects.length">Aucun projet cloud pour le moment.</p>
          </SaasCard>
          <SaasCard title="Votre usage">
            <div :class="$style.gauge">
              <div :class="$style.gaugeHead"><b>Projets cloud</b><span>{{ overview.projectCount }} / {{ overview.plan.maxCloudProjects ?? 'illimités' }}</span></div>
              <!-- Barre de progression uniquement quand le maximum est
                   fini : en illimité (projets ou historique) elle n'a
                   aucun sens (demande Nicolas 2026-12-18). -->
              <div v-if="overview.plan.maxCloudProjects" :class="$style.gaugeBar" role="progressbar" aria-label="Projets cloud utilisés" :aria-valuenow="overview.projectCount" aria-valuemin="0" :aria-valuemax="overview.plan.maxCloudProjects"><i :style="{ width: Math.min(100, overview.projectCount / overview.plan.maxCloudProjects * 100) + '%' }" /></div>
            </div>
            <p v-if="overview.classProjectCount" :class="$style.muted">{{ overview.classProjectCount }} projet(s) de classe, hors quota personnel.</p>
            <p :class="$style.muted">Historique de versions : {{ overview.plan.maxHistoryVersions ? overview.plan.maxHistoryVersions + ' versions' : 'illimité' }} · Sièges classe : {{ overview.plan.classesEnabled ? 'inclus dans Classe & Pro' : 'non inclus dans ' + overview.plan.name }}</p>
          </SaasCard><SaasCard title="Activité récente"><ul><li v-for="p in overview?.projects" :key="p.id">Projet {{ p.name }} modifié</li></ul></SaasCard><SaasCard title="Activité récente"><ul><li v-for="p in overview?.projects" :key="p.id">Projet {{ p.name }} modifié</li></ul></SaasCard>
        </template>
        <section v-else-if="tab === 'projects'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Mes projets</h2>
          <p v-if="classSession?.status === 'active'" :class="$style.info" role="status">Session à plusieurs active ({{ classSession.className }}) : tout projet créé ici ou dans l'éditeur sera enregistré dans cette classe et visible par votre enseignant, sans consommer vos projets personnels.</p>
          <form :class="$style.inline" @submit.prevent="createProject">
            <input v-model="newProject" placeholder="Nom du nouveau projet" required />
            <button :class="$style.primary">Créer</button>
          </form>
          <ul :class="$style.list">
            <li v-for="p in projects" :key="p.id"><strong>{{ p.name }}</strong><span v-if="p.classId">Classe : {{ p.className }}</span><span v-else>{{ p.visibility }}</span><NuxtLink to="/editor/">Ouvrir dans l’éditeur</NuxtLink><button type="button" @click="removeProject(p.id)">Supprimer</button></li>
          </ul>
        </section>
        <section v-else-if="tab === 'classes'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Ma classe</h2>
          <TeacherClassesPanel v-if="subInfo?.plan.classesEnabled" :classes="classes" :generated-codes="generatedCodes"
            @create="createClass" @rename="renameClass" @remove="removeClass" @generate="generateSessionCode" @toggle="toggleSession" @open-voice="(_classId, sessionId) => openVoiceWindow(sessionId)" />
          <p v-else>Ma classe est incluse dans le plan Classe &amp; Pro. <button type="button" :class="$style.linkBtn" @click="goTab('subscription')">Voir les offres</button></p>
        </section>
        <section v-else-if="tab === 'classProjects'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Projets par classe</h2>
          <ClassProjectsPanel v-if="subInfo?.plan.classesEnabled" :groups="classProjectGroups" :consultation="consultation" @consult="consultClassProject" />
          <p v-else>Projets par classe est inclus dans le plan Classe &amp; Pro. <button type="button" :class="$style.linkBtn" @click="goTab('subscription')">Voir les offres</button></p>
        </section>
        <section v-else-if="tab === 'profile'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Mon profil</h2>
          <form :class="$style.form" @submit.prevent="saveProfile">
            <fieldset :class="$style.formSection">
              <legend>Identité</legend>
              <label>Nom affiché<input v-model="profile.displayName" /></label>
              <label>Email<input :value="profile.email" disabled /></label>
            </fieldset>
            <fieldset :class="$style.formSection">
              <legend>Facturation</legend>
              <label>Nom facturé<input v-model="profile.billingName" placeholder="Nom ou raison sociale sur vos factures" /></label>
              <p :class="$style.muted">Nom qui apparaîtra sur vos factures. Laissez vide pour utiliser votre nom affiché.</p>
              <label>TVA intracommunautaire<input v-model="profile.billingVatNumber" /></label>
            </fieldset>
            <fieldset :class="$style.formSection">
              <legend>Adresse</legend>
              <label>Adresse de facturation<input v-model="profile.billingAddress" /></label>
            </fieldset>
            <button :class="$style.primary">Enregistrer</button>
          </form>
        </section>
        <section v-else-if="tab === 'subscription' && subInfo" :class="$style.flatSection"><h2 :class="$style.tabTitle">Mon abonnement</h2>
          <p>Plan actuel : <strong>{{ subInfo.plan.name }}</strong> — {{ subInfo.isOwner ? 'propriétaire, abonnement interne gratuit, sans limites' : (subInfo.subscription?.status ?? 'actif') }}<span v-if="!subInfo.isOwner && subInfo.subscription?.currentPeriodEnd"> · période jusqu’au {{ new Date(subInfo.subscription.currentPeriodEnd).toLocaleDateString('fr-FR') }}</span></p>
          <!-- Même apparence que le visuel de référence, y compris en état
               propriétaire : toggle, cartes d'offres, note et lien restent
               affichés ; seuls les libellés changent (aucun paiement ni
               portail Stripe pour le propriétaire). -->
          <p v-if="!subInfo.isOwner && subInfo.subscription?.status === 'impaye'" :class="$style.error">Paiement en échec : régularisez via le portail Stripe pour conserver votre plan.</p>
          <div :class="$style.inline" role="group" aria-label="Périodicité">
            <button type="button" :data-active="period === 'mensuel'" @click="period = 'mensuel'">Mensuel</button>
            <button type="button" :data-active="period === 'annuel'" @click="period = 'annuel'">Annuel</button>
          </div>
          <div :class="$style.grid">
            <div v-for="p in subInfo.plans" :key="p.code" :class="[$style.plan, (preselectedPlan === p.code || (subInfo.isOwner && p.code === 'classe_pro')) && $style.planHot]">
              <h3>{{ p.name }}</h3><span v-if="p.priceMonthlyCents === 0" :class="$style.planBadgeFree">GRATUIT</span><span v-if="subInfo.plan.code === p.code" :class="$style.planBadgeCurrent">Plan actuel</span><p :class="$style.big">{{ period === 'annuel' ? euros(p.priceYearlyCents) + '/an' : euros(p.priceMonthlyCents) + '/mois' }} TTC</p>
              <p>{{ euros(p.priceMonthlyCents) }} TTC/mois · {{ euros(p.priceYearlyCents) }} TTC/an<template v-if="p.code !== 'decouverte' && hasActivePaidSub && !isCurrentExact(p)"> · changement immédiat avec prorata, sans nouvel essai</template><template v-else-if="p.code !== 'decouverte' && subInfo.trialEligible"> · essai de {{ subInfo.trialDays }} jours (une seule fois)</template><template v-else-if="p.code !== 'decouverte' && !subInfo.isOwner && subInfo.trialDays > 0"> · essai unique déjà utilisé</template></p>
              <button v-if="subInfo.isOwner && p.code === 'classe_pro'" type="button" :class="$style.primary" disabled>Plan actuel — propriétaire</button>
              <button v-else-if="subInfo.isOwner" type="button" disabled>{{ p.code === 'decouverte' ? 'Gratuit' : 'Inclus' }}</button>
              <button v-else-if="p.code !== 'decouverte' && !isCurrentExact(p)" type="button" :class="$style.primary" :disabled="!subInfo.billingConfigured || !acceptTerms" @click="subscribe(p.code)">{{ hasActivePaidSub ? (p.code === subInfo.plan.code ? `Passer en ${period}` : `Changer pour ${p.name}`) : `Passer à ${p.name}` }}</button>
              <button v-else type="button" disabled>{{ p.code === subInfo.plan.code ? 'Plan actuel' : 'Gratuit' }}</button>
            </div>
          </div>
          <div v-if="pendingChange" :class="$style.changeConfirm" role="alertdialog" aria-label="Confirmer le changement de plan">
            <p>{{ pendingChangeText }}</p>
            <div :class="$style.inline">
              <button type="button" :class="$style.primary" @click="confirmChange">Confirmer le changement</button>
              <button type="button" @click="pendingChange = null">Annuler</button>
            </div>
          </div>
          <div v-if="!subInfo.isOwner && !hasActivePaidSub" :class="$style.inline">
            <input v-model="promoCode" placeholder="Code promo (optionnel)" aria-label="Code promo" />
            <button type="button" @click="validatePromo">Vérifier le code</button>
          </div>
          <p v-if="promoInfo" :class="$style.info" role="status">{{ promoInfo }}</p>
          <p v-if="promoError" :class="$style.error" role="alert">{{ promoError }}</p>
          <label v-if="!subInfo.isOwner" :class="$style.terms">
            <input v-model="acceptTerms" type="checkbox" />
            <span>J'accepte les <NuxtLink to="/cgv" target="_blank" rel="noopener">conditions générales de vente et d'utilisation</NuxtLink><template v-if="cgvVersion"> (version {{ cgvVersion }})</template> et je demande l'exécution immédiate de l'abonnement en renonçant expressément à mon droit de rétractation pour ce contenu numérique (art. L221-28 du Code de la consommation).</span>
          </label>
          <p v-if="subInfo.isOwner" :class="$style.muted">Compte propriétaire : abonnement interne gratuit et sans limites — aucun paiement, aucune facture et aucun portail Stripe à gérer. Les tarifs ci-dessus sont ceux proposés à vos clients.</p>
          <p v-else-if="!subInfo.billingConfigured" :class="$style.muted">Paiement Stripe non configuré sur ce serveur : aucun prélèvement n’est possible pour le moment.</p>
          <p v-else :class="$style.muted">Prix TTC. Paiement hébergé par Stripe (mode test pendant la bêta) : aucune carte ne transite par ArduinoBlock Studio. Un abonnement en cours conserve son prix jusqu’à un changement d’offre : changer de plan ou de période met à jour le même abonnement avec effet immédiat et prorata (upgrade facturé, downgrade crédité), sans second abonnement ni nouvel essai. Facture légale émise via Abby après chaque paiement.{{ subInfo.billingDevMode ? ' Mode développement local : paiement simulé.' : '' }}</p>
          <button v-if="subInfo.isOwner" type="button" :class="$style.linkBtn" @click="goTab('classes')">Gérer ma classe</button>
          <button v-else type="button" :class="$style.linkBtn" :disabled="!subInfo.billingConfigured" @click="openPortal">Gérer mon abonnement (portail Stripe)</button>
        </section>
        <section v-else-if="tab === 'invoices'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Mes factures</h2>
          <ul :class="$style.list"><li v-for="i in invoices" :key="i.id"><strong>{{ i.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ i.id }}</strong><span>{{ euros(i.amountCents) }} · {{ i.status }}</span><NuxtLink v-if="i.abbyInvoiceId" :to="`/api/me/invoices/${i.id}/pdf`"><span aria-hidden="true">📄</span> PDF</NuxtLink><span v-else>Facture en cours d’émission</span></li></ul>
          <p v-if="!invoices.length">Aucune facture pour le moment.</p>
        </section>
        <section v-else-if="tab === 'security'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Sécurité</h2>
          <p>Double authentification (TOTP) : <strong>{{ session?.totpEnabled ? 'activée' : 'non activée' }}</strong></p>
          <template v-if="!session?.totpEnabled">
            <button v-if="!totp" type="button" :class="$style.primary" @click="enrollTotp">Activer la double authentification</button>
            <div v-else :class="$style.form">
              <img :src="totp.qrDataUrl" alt="QR code d’enrôlement TOTP" width="220" height="220" />
              <p>Scannez avec votre application d’authentification, ou saisissez la clé : <code>{{ totp.secret }}</code></p>
              <label>Code à 6 chiffres<input v-model="totpCode" inputmode="numeric" /></label>
              <button type="button" :class="$style.primary" @click="verifyTotp">Confirmer</button>
            </div>
          </template>
          <button v-else type="button" @click="disableTotp">Désactiver la double authentification</button>
          <p :class="$style.muted">Export de vos données : <a href="/api/me/export">télécharger en JSON</a>. La suppression du compte est disponible sur demande au support pendant la bêta.</p>
        </section>
        <template v-else-if="tab === 'preferences'">
          <div>
            <h2 :class="$style.prefTitle">Préférences</h2>
            <p :class="$style.muted">Personnalisez l'apparence de votre espace et la recherche par IA locale de ce navigateur.</p>
          </div>
          <form :class="$style.form" @submit.prevent="saveProfile">
            <ThemePreferenceCards v-model="profile.themePreference" />
            <!-- Suffixe du titre (SPEC-91, Classe & Pro / propriétaire) :
                 section plate, aucune carte imbriquée. Vide = aucun
                 suffixe, header sans tiret. -->
            <fieldset :class="$style.formSection">
              <legend>Titre personnalisé</legend>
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
            </fieldset>
            <div :class="$style.prefActions">
              <button :class="$style.prefSave">Enregistrer</button>
            </div>
          </form>
          <LocalAiSearchPreference />
        </template>
        <HelpSupportPanel v-else-if="tab === 'help'" @navigate="navigateTab" />
      </div>
    </div>
    <!-- Page enfant de l’onglet (/dashboard/<onglet>) : le contenu est
         rendu par cette page parente selon l’URL, l’enfant ne fait que
         matérialiser la route distincte de chaque onglet. -->
    <NuxtPage />
    <ImportSketchModal v-if="importOpen" :can-import="canImportSketch" :plan-name="session?.plan?.name" @close="importOpen = false" @imported="onSketchImported" />
  <button :class="$style.burgerButton" type="button" aria-label="Ouvrir le menu" @click="toggleMobileNav">☰</button><div v-if="mobileNavOpen" :class="$style.navSheet"><NuxtLink to="/dashboard/vue-ensemble" @click="closeMobileNav">Vue d’ensemble</NuxtLink><NuxtLink to="/dashboard/projets" @click="closeMobileNav">Mes projets</NuxtLink><NuxtLink to="/dashboard/classe" @click="closeMobileNav">Ma classe</NuxtLink><NuxtLink to="/dashboard/projets-classe" @click="closeMobileNav">Projets de classe</NuxtLink><NuxtLink to="/dashboard/profil" @click="closeMobileNav">Mon profil</NuxtLink><NuxtLink to="/dashboard/abonnement" @click="closeMobileNav">Mon abonnement</NuxtLink><NuxtLink to="/dashboard/factures" @click="closeMobileNav">Mes factures</NuxtLink><NuxtLink to="/dashboard/securite" @click="closeMobileNav">Sécurité</NuxtLink><NuxtLink to="/dashboard/preferences" @click="closeMobileNav">Préférences</NuxtLink><NuxtLink to="/dashboard/aide" @click="closeMobileNav">Aide / Support</NuxtLink></div><nav :class="$style.bottomBar" aria-label="Sections principales"><NuxtLink to="/dashboard/vue-ensemble">Vue d’ensemble</NuxtLink><NuxtLink to="/dashboard/projets">Mes projets</NuxtLink><NuxtLink to="/dashboard/classe">Ma classe</NuxtLink><NuxtLink to="/dashboard/profil">Mon profil</NuxtLink></nav></SaasShell>
</template>
<style module>
.layout { display: grid; grid-template-columns: 228px minmax(0, 1fr); gap: 24px; margin-top: 28px; align-items: start; }
.side { display: grid; gap: 6px; background: var(--saas-card); border: 1px solid var(--saas-line); border-radius: 12px; padding: 16px 12px; }
.sideTab { display: block; text-decoration: none; text-align: left; padding: 10px 11px; border-radius: 8px; color: var(--saas-label); background: transparent; border: 0; cursor: pointer; font-weight: 600; font-size: 14.5px; min-height: 40px; }
.sideTab[data-active="true"] { background: rgba(20,184,166,.18); color: var(--saas-link, var(--abs-accent-soft)); }
.sideLink { display: block; text-align: left; padding: 10px 11px; border-radius: 8px; color: var(--abs-amber-soft); font-weight: 700; font-size: 14.5px; min-height: 40px; text-decoration: none; }
.sideLink:hover { background: rgba(251,191,36,.14); }
.content { display: grid; gap: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 20px; }
.big { font-size: 28px; font-weight: 800; color: var(--saas-fg); }
.list { display: grid; gap: 10px; list-style: none; margin-top: 14px; }
.list li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border-bottom: 1px solid var(--saas-line); padding: 13px 4px; }
.list span { color: var(--saas-muted); } .list a { color: var(--saas-link); margin-inline-start: auto; }
.inline { display: flex; gap: 10px; flex-wrap: wrap; }
.inline input, .form input, .form select { background: var(--saas-input); border: 1px solid var(--saas-input-line); border-radius: 10px; padding: 11px 14px; color: var(--saas-fg); min-height: 46px; flex: 1; }
.form { display: grid; gap: 15px; margin-top: 8px; }
.formSection { display: grid; gap: 15px; border: 0; border-top: 1px solid var(--saas-line); padding: 20px 0 4px; margin: 0; min-width: 0; }
.formSection legend { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: var(--abs-muted); font-weight: 700; padding: 0 6px; }
.formSection .muted { margin-top: 0; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label); }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; }
.linkBtn { color: var(--saas-link); background: transparent; border: 0; cursor: pointer; text-decoration: underline; padding: 6px 0; }
.planHot { border: 2px solid #2dd4bf !important; box-shadow: 0 0 0 3px #2dd4bf33; }
.plan { border: 1px solid #1d5a55; border-radius: 14px; padding: 18px; display: grid; gap: 8px; }
.sideGroup { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: var(--abs-muted); margin: 16px 10px 8px; } .sideTab { width: 100%; box-sizing: border-box; } .hello { font-size: 24px; font-weight: 800; } .ghostBtn { background: transparent; cursor: pointer; font: inherit; border: 1px solid var(--saas-input-line); border-radius: 10px; padding: 11px 18px; min-height: 46px; display: inline-flex; align-items: center; color: var(--saas-link) !important; text-decoration: none; font-weight: 700; } .gauge { margin-bottom: 18px; } .gaugeHead { display: flex; justify-content: space-between; gap: 12px; font-size: 14.5px; margin-bottom: 7px; } .gaugeBar { height: 10px; border-radius: 999px; background: var(--saas-line); overflow: hidden; } .gaugeBar i { display: block; height: 100%; border-radius: 999px; background: var(--abs-brand); }
.muted { color: var(--saas-muted); margin-top: 14px; } .muted a, .content a { color: var(--saas-link); }
.error { color: var(--saas-error); margin-top: 16px; } .info { color: var(--saas-link); margin-top: 16px; }
@media (max-width: 800px) { .layout { grid-template-columns: 1fr; } .side { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); } }
.changeConfirm{border:1px solid #2dd4bf;border-radius:12px;padding:16px;margin:16px 0;display:grid;gap:12px;line-height:1.55}
.terms{display:flex;gap:10px;align-items:flex-start;line-height:1.5;margin:14px 0}.terms input{margin-top:3px;width:18px;height:18px;flex:none}.terms a{text-decoration:underline}
.prefTitle { font-size: 34px; font-weight: 800; letter-spacing: -.02em; }
.prefActions { display: flex; justify-content: flex-end; margin-top: 6px; }
.prefSave { background: var(--abs-accent-bg); color: #042f2e; font-weight: 800; font-size: 16px; border: 0; border-radius: 10px; padding: 13px 26px; min-height: 50px; cursor: pointer; }
.prefSave:hover { background: #2dd4bf; }
.flatSection { display: grid; gap: 18px; align-content: start; }
.tabTitle { font-size: 24px; font-weight: 800; letter-spacing: -.01em; }
/* LOT3 dashboard responsive */.flatSection{padding:0;background:transparent;border:0;box-shadow:none}.bottomBar,.burgerButton,.navSheet{display:none}.planBadgeFree{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:11px;font-weight:800;letter-spacing:.04em}.planBadgeCurrent{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:var(--abs-teal);color:#fff;font-size:11px;font-weight:800}.plan{display:flex;flex-direction:column}.plan button{margin-top:auto;width:100%}.plan:first-child :global([class*=big]){color:#15803d;font-size:30px;font-weight:800}@media (max-width:760px){.bottomBar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:grid;grid-template-columns:repeat(4,1fr);background:var(--abs-surface);border-top:1px solid var(--abs-line);padding:8px}.bottomBar a{text-align:center;font-size:11px;font-weight:700;color:var(--abs-text);text-decoration:none;padding:8px 2px}.burgerButton{position:fixed;top:14px;right:14px;z-index:61;display:block;width:44px;height:44px;border-radius:12px;border:1px solid var(--abs-line);background:var(--abs-surface);color:var(--abs-text);font-size:20px}.navSheet{position:fixed;inset:64px 12px auto 12px;z-index:61;display:grid;gap:4px;background:var(--abs-surface);border:1px solid var(--abs-line);border-radius:16px;padding:12px;box-shadow:0 18px 40px rgba(15,23,42,.22)}.navSheet a{padding:10px;color:var(--abs-text);font-weight:700;text-decoration:none}table{display:block;overflow-x:auto}tbody,tr,td{display:block;width:100%}}@media (max-width:760px){.side{display:none!important}.grid{grid-template-columns:repeat(2,1fr)!important}main{padding-bottom:84px}}:global([class*=card]:has([class*=card])){background:transparent!important;border:0!important;box-shadow:none!important}.planBadgeFree,.planBadgeCurrent{align-self:flex-start}@media (max-width:760px){.grid:has(>.plan){grid-template-columns:1fr!important}}.layout{margin:24px -32px -32px;grid-template-columns:240px minmax(0,1fr);gap:0}.side{background:var(--abs-sidebar-client);border:0;border-radius:0;padding:24px 16px;min-height:72vh}.side button{color:var(--abs-text)}.side button[data-active=true]{background:var(--abs-teal);color:#fff}.content{padding:4px 32px 32px}@media (max-width:800px){.layout{margin:16px 0 0}.content{padding:0}}.side [data-active=true]{background:var(--abs-teal)!important;color:#fff!important}@media(min-width:901px){.settingsSearchWrap{max-width:640px}.layout{gap:20px}.card{border-radius:16px;padding:20px}}</style>
