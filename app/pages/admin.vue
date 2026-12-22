<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { canAdmin, type Capability } from '#shared/saas/permissions'
import { authPathWithRedirect } from '#shared/saas/authRedirect'
const mobileNavOpen = ref(false)
const menuButton = ref<HTMLButtonElement>()
const menu = ref<HTMLElement>()

function closeMobileNav() {
  if (!mobileNavOpen.value) return
  mobileNavOpen.value = false
  menuButton.value?.focus({ preventScroll: true })
}
function onMenuFocusOut(event: FocusEvent) {
  const next = event.relatedTarget
  if (!mobileNavOpen.value || !(next instanceof Node)) return
  // Tab peut quitter le menu dans les deux sens. Conserver la nouvelle cible
  // du clavier, contrairement à Échap qui rend le focus au bouton.
  if (next !== menuButton.value && !menu.value?.contains(next)) mobileNavOpen.value = false
}
async function toggleMobileNav() {
  if (mobileNavOpen.value) return closeMobileNav()
  mobileNavOpen.value = true
  await nextTick()
  menu.value?.querySelector<HTMLButtonElement>('[data-active="true"]')?.focus()
}

useSeoMeta({ title: 'Administration — ArduinoBlock Studio', robots: 'noindex' })
const route = useRoute()
const session = ref<any>(null)
const error = ref('')
const info = ref('')
const kpi = ref<any>(null); const users = ref<any[]>([]); const subs = ref<any>(null)
const plans = ref<any[]>([]); const promos = ref<any[]>([]); const flags = ref<any[]>([])
const admins = ref<any[]>([]); const auditEntries = ref<any[]>([]); const support = ref<any>(null); const projects = ref<any[]>([]); const auditFilter = ref('')
const search = ref('')
watch(() => route.query.q, q => { search.value = typeof q === 'string' ? q.trim() : '' }, { immediate: true })

const designate = ref({ userId: 0, role: 'support' })
const pricing = ref<any>(null); const trialForm = ref({ trialDays: 14 })
// Prix Stripe (ADR-0033) : dropdowns alimentés par l'API Stripe via
// /api/admin/plans, sélection persistée en base (ID + montant).
const stripeCatalog = ref<any>(null)
const planStripe = ref<Record<number, { monthly: string, yearly: string }>>({})
const isOwner = () => session.value?.adminRole === 'proprietaire'
const isReadonly = () => session.value?.adminRole === 'super_admin_readonly'
const pricedPlan = (code: string) => pricing.value?.plans?.find((pl: any) => pl.code === code)
function syncPlanStripe() {
  planStripe.value = Object.fromEntries(plans.value.map((pl: any) => {
    const priced = pricedPlan(pl.code)
    return [pl.id, { monthly: priced?.stripePriceMonthlyId ?? '', yearly: priced?.stripePriceYearlyId ?? '' }]
  }))
}
function planSelection(pl: any) {
  planStripe.value[pl.id] ??= { monthly: '', yearly: '' }
  return planStripe.value[pl.id]!
}
const stripeOptions = (interval: string) => (stripeCatalog.value?.prices ?? []).filter((pr: any) => pr.interval === interval)
const selectionStatus = (code: string, period: string) =>
  stripeCatalog.value?.selections?.find((x: any) => x.planCode === code && x.period === period)
const priceOptionLabel = (pr: any) =>
  `${(pr.amountCents / 100).toFixed(2).replace('.', ',')} ${String(pr.currency).toUpperCase()} TTC / ${pr.interval === 'year' ? 'an' : 'mois'} — ${pr.nickname || pr.productName || 'Produit Stripe'} (${pr.id})${pr.taxBehavior && pr.taxBehavior !== 'inclusive' ? ` · taxe : ${pr.taxBehavior}` : ''}`
// Le propriétaire peut modifier les pages légales. Le rôle lecture seule peut les consulter.
const legalTabs = [
  ['legal-mentions', 'Mentions légales (éditeur)', 'mentions-legales', '/mentions-legales'],
  ['legal-cgv', 'CGV / CGU (éditeur)', 'cgv', '/cgv'],
  ['legal-confidentialite', 'Confidentialité (éditeur)', 'confidentialite', '/confidentialite'],
] as const
type AdminLink = readonly [key: string, label: string, capability?: Capability]
type AdminGroup = readonly [title: string, links: readonly AdminLink[]]
const sections: AdminGroup[] = [
  ['Plateforme', [
    ['kpi', 'Vue d’ensemble plateforme', 'kpi'],
    ['users', 'Utilisateurs & clients', 'users'],
    ['subscriptions', 'Abonnements & paiements', 'subscriptions'],
  ]],
  ['Offre & revenus', [
    ['plans', 'Plans & prix', 'plans'],
    ['promos', 'Codes promo', 'promo'],
    ['flags', 'Feature flags', 'flags'],
  ]],
  ['Contenu & gouvernance', [
    ['projects', 'Projets & contenu', 'support'],
    ['support', 'Support & modération', 'support'],
    ['admins', 'Super admins & rôles'],
    ['audit', 'Journal d’audit', 'audit'],
    ['settings', 'Paramètres plateforme', 'plans'],
  ]],
  ['Pages légales', legalTabs.map(([key, label]) => [key, label, 'legal_consult'] as const)],
]
const groups = computed(() => sections
  .map(([group, items]) => [group, items.filter(([, , cap]) => !cap || canAdmin(session.value?.adminRole, cap))] as const)
  .filter(([, items]) => items.length))
const tabKeys = computed(() => groups.value.flatMap(([, items]) => items.map(([key]) => key)))
const quickLinks = [
  ['kpi', 'Vue d’ensemble'], ['users', 'Utilisateurs'], ['subscriptions', 'Paiements'], ['support', 'Support'],
] as const
const activeShortcut = computed(() => {
  const section = tab.value ?? ''
  if (['subscriptions', 'plans', 'promos'].includes(section)) return 'subscriptions'
  if (['users', 'admins'].includes(section)) return 'users'
  if (['projects', 'support'].includes(section)) return 'support'
  return section === 'kpi' ? 'kpi' : undefined
})
const shortcuts = computed(() => quickLinks.filter(([key]) => tabKeys.value.includes(key)))
const tab = computed(() => {
  const key = route.query.tab
  return typeof key === 'string' && tabKeys.value.includes(key) ? key : tabKeys.value[0]
})
function openTab(key: string) {
  closeMobileNav()
  if (key !== tab.value) return navigateTo(key === 'kpi' ? '/admin' : `/admin?tab=${key}`)
}
watch(tab, closeMobileNav)

const date = (value?: string) => value
  ? new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
  : '—'
const initials = (value?: string) => (value || '?').trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
const defaultPlans: Record<string, string> = { decouverte: 'Découverte', maker: 'Maker', classe_pro: 'Classe & Pro' }
const planLabel = (code: string) => plans.value.find(plan => plan.code === code)?.name ?? defaultPlans[code] ?? code
const tabTitle = computed(() => groups.value.flatMap(([, items]) => items).find(([key]) => key === tab.value)?.[1])
const demoTab = computed(() => session.value?.devMode && ['kpi', 'users', 'subscriptions', 'promos', 'projects', 'support', 'admins', 'audit'].includes(tab.value ?? ''))
const subtitles = computed<Record<string, string>>(() => ({
  kpi: `${new Date().toLocaleDateString('fr-FR', { dateStyle: 'full' })} · revenus et abonnés de la plateforme`,
  users: `${users.value.length} comptes clients · recherche instantanée · la confirmation des actions sensibles est obligatoire et chaque action est journalisée`,
  subscriptions: `${kpi.value?.subscriptions ?? '—'} ${kpi.value?.subscriptions === 1 ? 'abonnement actif' : 'abonnements actifs'} · ${kpi.value?.unpaid ?? '—'} ${kpi.value?.unpaid === 1 ? 'paiement en échec' : 'paiements en échec'} · factures et avoirs`,
  plans: 'Modifiez les tarifs et les limites. La page d’accueil, les abonnements et les limites appliquées suivent automatiquement. Les abonnés en cours gardent leur prix jusqu’au changement d’offre.',
  promos: 'Réductions sur la première échéance, avec date de fin et plafond d’utilisation',
  flags: 'Activez une fonctionnalité par plan, sans redéployer. Testez une nouveauté avec les abonnés Maker avant de l’ouvrir à tous.',
  projects: `${projects.value.length} projets cloud · modération des projets partagés publiquement`,
  support: `${support.value?.users?.length ?? '—'} comptes · ${support.value?.suspended?.length ?? '—'} suspensions en cours · historique des actions`,
  admins: 'Qui a accès à ce back-office, et avec quels droits. Ce sont les seules personnes qui voient cette page.',
  audit: 'Qui a fait quoi, quand, dans ce back-office. Aucune entrée ne peut être modifiée ou effacée, même par le propriétaire.',
  settings: 'Réglages généraux de la plateforme — chaque changement est inscrit au journal d’audit.',
}))
const accountNames = computed(() => new Map(users.value.map(user => [user.email, user.displayName])))
const projectDetail = ref<string | number | null>(null)
const accessNames: Record<string, string> = {
  prive: 'Privé', partage_lecture: 'Partagé en lecture', partage_edition: 'Partagé en édition', public: 'Public',
}
const paymentStates: Record<string, string> = {
  actif: 'Actif', annule: 'Annulé', essai: 'Essai', impaye: 'Paiement échoué', pause: 'En pause',
  en_attente: 'En attente', payee: 'Payée', rapprochee: 'Rapprochée', annulee: 'Annulée',
}
const roleNames: Record<string, string> = {
  proprietaire: 'Propriétaire', super_admin: 'Super admin', super_admin_readonly: 'Super admin Readonly',
  finance: 'Finance', support: 'Support',
}
const permissionRows: [string, Capability][] = [
  ['Voir les clients et leurs fiches', 'users'], ['Support et modération', 'support'], ['Gérer les limites des plans', 'plans'],
  ['Gérer les prix et les essais', 'pricing'], ['Gérer les codes promo', 'promo'], ['Gérer les feature flags', 'flags'],
  ['Désigner ou révoquer un super admin', 'designate_admin'],
]
const delegatedRoles = ['super_admin', 'support', 'finance'] as const
const moderationQuery = ref('')
function openAccount(email: string) {
  moderationQuery.value = email
  openTab('support')
}
watch(tab, value => { if (value !== 'support') moderationQuery.value = '' })

function exportCsv(name: string, rows: (string | number)[][]) {
  // Neutraliser les formules de tableur, y compris dans les noms fournis par les clients.
  const cell = (value: string | number) => {
    const raw = String(value ?? '')
    const safe = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const csv = rows.map(row => row.map(cell).join(';')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}
function exportKpi() {
  if (!kpi.value) return
  exportCsv('kpi-admin.csv', [
    ['Indicateur', 'Valeur'], ['Comptes', kpi.value.users],
    ['Projets', kpi.value.projects], ['MRR centimes', kpi.value.mrrCents],
  ])
}
const filteredUsers = computed(() => users.value.filter(u => !search.value ||
  `${u.displayName} ${u.email} ${u.planCode} ${u.status}`.toLowerCase().includes(search.value.trim().toLowerCase())))
function exportUsers() {
  exportCsv('clients.csv', [
    ['Nom', 'Email', 'Plan', 'Statut', 'Inscription'],
    ...filteredUsers.value.map(u => [u.displayName, u.email, u.planCode, u.status, u.createdAt]),
  ])
}
const auditLabels: Record<string, string> = {
  'admin.designate': 'Attribution d’un rôle', 'admin.revoke': 'Révocation d’un rôle',
  'flag.upsert': 'Enregistrement d’une fonctionnalité', 'flag.delete': 'Suppression d’une fonctionnalité',
  'flag.enable': 'Activation d’une fonctionnalité', 'flag.disable': 'Désactivation d’une fonctionnalité',
  'user.suspend': 'Suspension du compte', 'user.reactivate': 'Réactivation du compte',
  'plan.update': 'Modification d’un plan', 'settings.update': 'Modification des paramètres',
  'promo.create': 'Création d’un code promo', 'promo.cancel': 'Annulation d’un code promo',
}
const auditGroup = ref('Tous les types')
const categories: Record<string, string> = {
  user: 'Clients', billing: 'Argent', subscription: 'Argent', invoice: 'Argent', plan: 'Offre & prix',
  promo: 'Offre & prix', flag: 'Offre & prix', admin: 'Rôles & accès', legal: 'Contenu', project: 'Contenu',
}
const category = (action: string) => categories[action.split(/[._-]/)[0]!] ?? 'Autres'
const auditGroups = computed(() => ['Tous les types', ...new Set(auditEntries.value.map(e => category(e.action)))])
const filteredAudit = computed(() => auditEntries.value.filter(e =>
  (auditGroup.value === 'Tous les types' || auditGroup.value === category(e.action)) &&
  [e.action, auditLabels[e.action], e.actorEmail, e.targetType, e.targetId].join(' ').toLowerCase().includes(auditFilter.value.trim().toLowerCase())))

const dialog = ref<HTMLDialogElement>()
const confirmation = ref<{ message: string, submit: () => void }>()
async function confirmAct(message: string, fn: () => Promise<any>, done: string, label?: string) {
  confirmation.value = { message, submit: () => act(fn, done, label) }
  await nextTick()
  dialog.value?.showModal()
}
function finishConfirmation(accepted: boolean) {
  const request = confirmation.value
  dialog.value?.close()
  confirmation.value = undefined
  if (accepted) request?.submit()
}
// Loader plein écran (SPEC-88) : toute action d'administration passant
// par act() affiche l'overlay avec son libellé, bloque les interactions
// (overlay + inert + garde anti-double-soumission) et disparaît en
// succès comme en erreur (finally), rechargement des données inclus.
const pendingLabel = ref('')
const initializing = ref(true)
async function tryFetch(url: string) { try { return await $fetch<any>(url) } catch { return null } }
async function load() {
  try {
    session.value = await $fetch('/api/auth/session')
    if (!session.value.adminRole) { error.value = 'Accès administration refusé : ce compte n’a pas de rôle d’administration.'; return }
    if (!session.value.totpEnabled) { error.value = 'MFA TOTP obligatoire : activez la double authentification dans Mon espace → Sécurité avant d’accéder à l’administration.'; return }
    kpi.value = await tryFetch('/api/admin/overview')
    users.value = (await tryFetch('/api/admin/users'))?.users ?? []
    subs.value = await tryFetch('/api/admin/subscriptions')
    const plansRes = await tryFetch('/api/admin/plans')
    plans.value = plansRes?.plans ?? []; pricing.value = plansRes?.pricing ?? (await tryFetch('/api/admin/settings'))?.pricing ?? null
    stripeCatalog.value = plansRes?.stripe ?? null
    if (pricing.value) trialForm.value.trialDays = pricing.value.trialDays
    syncPlanStripe()
    promos.value = (await tryFetch('/api/admin/promo-codes'))?.promoCodes ?? []
    flags.value = (await tryFetch('/api/admin/feature-flags'))?.flags ?? []
    admins.value = (await tryFetch('/api/admin/admins'))?.admins ?? []
    auditEntries.value = (await tryFetch('/api/admin/audit'))?.entries ?? []
    support.value = await tryFetch('/api/admin/support')
    projects.value = (await tryFetch('/api/admin/projects'))?.projects ?? []
  } catch (e: any) {
    if (e?.statusCode === 401 || e?.response?.status === 401) await navigateTo(authPathWithRedirect('/connexion', route.fullPath))
    else error.value = e?.data?.statusMessage ?? 'Administration momentanément indisponible.'
  } finally { initializing.value = false }
}
onMounted(load)
async function act(fn: () => Promise<any>, message: string, label = 'Action en cours…') {
  if (pendingLabel.value) return
  pendingLabel.value = label
  try {
    // La note serveur prime quand elle existe (ex. synchronisation
    // groupe Cognito, avertissement d'échec partiel SPEC-86).
    const r = await fn(); info.value = r?.note ?? message; error.value = ''; await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Action refusée.' }
  finally { pendingLabel.value = '' }
}
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
</script>
<template>
  <SaasShell admin site-footer title="Administration de la plateforme" :subtitle="session ? `${session.user.displayName} · ${session.adminRole}` : 'Chargement…'" :display-name="session?.user.displayName"
    :user-meta="isOwner() ? 'Super admin · Propriétaire' : isReadonly() ? 'Lecture seule' : roleNames[session?.adminRole]"
    :user-email="session?.user.email">
    <p v-if="initializing" :class="$style.initialLoading" role="status">Chargement de l’administration…</p>
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info">{{ info }}</p>
    <p v-if="isReadonly()" :class="$style.info" role="note">Super admin Readonly : accès en lecture seule à tout le dashboard administrateur. Aucune fonction d’écriture n’est accessible (refus serveur sur toutes les routes d’écriture).</p>
    <div v-if="!initializing && session?.adminRole && session?.totpEnabled" :class="$style.layout" :aria-busy="!!pendingLabel" :inert="!!pendingLabel || undefined">
      <button ref="menuButton" type="button" :class="$style.burgerButton" aria-controls="admin-sections"
        :aria-expanded="mobileNavOpen" :aria-label="mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'"
        @click="toggleMobileNav" @keydown.esc="closeMobileNav" @focusout="onMenuFocusOut">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path :d="mobileNavOpen ? 'M6 6l12 12M6 18L18 6' : 'M3 5h18M3 12h18M3 19h18'" />
        </svg>
      </button>
      <div v-if="mobileNavOpen" :class="$style.scrim" aria-hidden="true" @click="closeMobileNav" />
      <nav id="admin-sections" ref="menu" :class="[$style.side, mobileNavOpen && $style.navSheet]"
        aria-label="Sections administration" @keydown.esc="closeMobileNav" @focusout="onMenuFocusOut">
        <template v-for="[group, items] in groups" :key="group">
          <h4 :class="$style.sideGroup">{{ group }}</h4>
          <button v-for="[key, label] in items" :key="key" type="button" :data-active="tab === key" :aria-current="tab === key ? 'page' : undefined" @click="openTab(key)">{{ label }}<span v-if="key === 'subscriptions' && kpi?.unpaid" :class="$style.badge">{{ kpi.unpaid }}</span><span v-if="key === 'support' && support?.suspended?.length" :class="$style.badge">{{ support.suspended.length }}</span></button>
        </template>
      </nav>
      <div :class="$style.content" :data-admin-tab="tab">
        <div v-if="tab && subtitles[tab]" :class="$style.heading">
          <h2>{{ tabTitle }}</h2>
          <span v-if="demoTab" :class="$style.demo">Données d’exemple</span>
          <p>{{ subtitles[tab] }}</p>
        </div>
        <template v-if="tab === 'kpi'">
          <AdminOverviewPanel v-if="kpi" :kpi="kpi" :plans="plans" :invoices="subs?.invoices" :read-only="isReadonly()"
            @export="exportKpi"
            @retry="act(() => $fetch('/api/admin/billing/retry-abby', { method: 'POST' }), 'Reprise Abby lancée.', 'Relance de l’émission Abby en cours…')" />
          <p v-else :class="$style.muted">Indicateurs indisponibles.</p>
        </template>
        <section v-else-if="tab === 'users'" :class="$style.flatSection">
          <div :class="$style.toolbar">
            <label><span :class="$style.mobileTitle">Recherche</span>
              <input v-model="search" type="search" placeholder="Rechercher un utilisateur…" aria-label="Rechercher un utilisateur" />
            </label>
            <button type="button" :class="[$style.secondary, $style.exportUsers]" aria-label="Exporter CSV" @click="exportUsers">
              Exporter <i class="fa-solid fa-file-excel" aria-hidden="true" />
            </button>
          </div>
          <div :class="$style.card">
            <h3 :class="$style.mobileTitle">Clients</h3>
            <div :class="[$style.userRow, $style.userHead]">
              <span>Utilisateur</span><span>Plan</span><span>Statut</span><span>Inscrit le</span><span>Actions</span>
            </div>
            <ul :class="$style.list">
              <li v-for="u in filteredUsers" :key="u.id" :class="$style.userRow">
                <div :class="$style.identity">
                  <span :class="$style.avatar" aria-hidden="true">{{ initials(u.displayName) }}</span>
                  <div><strong>{{ u.displayName }}</strong><p>{{ u.email }}<template v-if="u.adminRole"> · {{ roleNames[u.adminRole] }}</template></p></div>
                </div>
                <p :class="$style.mobileTitle">{{ u.email }} · {{ planLabel(u.planCode) }} · inscrit le {{ date(u.createdAt) }}<template v-if="u.adminRole"> · {{ roleNames[u.adminRole] }}</template></p>
                <span :class="$style.plan">{{ planLabel(u.planCode) }}</span>
                <span :class="$style.status" :data-state="u.status">{{ u.status }}</span>
                <span :class="$style.registered">{{ date(u.createdAt) }}</span>
                <button type="button" :class="$style.small" @click="openAccount(u.email)">Fiche client</button>
              </li>
            </ul>
            <p v-if="!filteredUsers.length">Aucun utilisateur trouvé.</p>
          </div>
        </section>
        <section v-else-if="tab === 'subscriptions'" :class="$style.flatSection">
          <div :class="$style.card">
            <h3 :class="$style.mobileTitle">Abonnements</h3>
            <ul :class="$style.list">
              <li v-for="s in subs?.subscriptions" :key="s.id">
                <div><strong>{{ accountNames.get(s.email) || s.email }} — {{ planLabel(s.planCode) }} {{ s.billingPeriod }}</strong>
                  <p v-if="accountNames.get(s.email)">{{ s.email }}</p>
                  <p v-if="s.trialEndsAt && s.status === 'essai'">Fin d’essai le {{ date(s.trialEndsAt) }}</p>
                  <p v-else>Depuis le {{ date(s.createdAt) }}<template v-if="s.currentPeriodEnd"> · fin de période le {{ date(s.currentPeriodEnd) }}</template></p>
                </div>
                <span :class="$style.status" :data-state="s.status">{{ paymentStates[s.status] || s.status }}</span>
              </li>
            </ul>
            <p v-if="!subs?.subscriptions?.length">Aucun abonnement à afficher.</p>
          </div>
          <div :class="$style.card">
            <h3>Factures et avoirs</h3>
            <ul :class="$style.list">
              <li v-for="i in subs?.invoices" :key="i.id">
                <div><strong>{{ i.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ i.id }} — {{ euros(i.amountCents) }}</strong>
                  <p>{{ date(i.issuedAt || i.createdAt) }}<template v-if="i.abbyLastError"> · {{ i.abbyLastError }}</template></p>
                </div>
                <span :class="$style.status" :data-state="i.status">{{ paymentStates[i.status] || i.status }}</span>
              </li>
            </ul>
            <p v-if="!subs?.invoices?.length">Aucune facture à afficher.</p>
          </div>
        </section>
        <section v-else-if="tab === 'plans'" :class="$style.flatSection">
          <div :class="$style.plans">
            <form v-for="p in plans" :key="p.id" :class="[$style.card, $style.planForm]" :data-plan="p.code" @submit.prevent="act(() => $fetch(`/api/admin/plans/${p.id}`, { method: 'PATCH', body: isOwner() && p.code !== 'decouverte' ? { stripePriceMonthlyId: planSelection(p).monthly, stripePriceYearlyId: planSelection(p).yearly, maxCloudProjects: p.maxCloudProjects || null, maxHistoryVersions: p.maxHistoryVersions || null } : { maxCloudProjects: p.maxCloudProjects || null, maxHistoryVersions: p.maxHistoryVersions || null } }), 'Plan enregistré : prix Stripe sélectionnés reflétés partout.', `Enregistrement du plan ${p.name} en cours…`)">
              <h3>{{ p.name }}</h3>
              <template v-if="p.code === 'decouverte'">
                <label>Prix mensuel TTC (€)<input value="0" readonly /></label>
                <label>Prix annuel TTC (€)<input value="0" readonly /></label>
              </template>
              <template v-else>
                <label>Prix Stripe mensuel
                  <select v-model="planSelection(p).monthly" :title="stripeOptions('month').find((pr: any) => pr.id === planSelection(p).monthly) ? priceOptionLabel(stripeOptions('month').find((pr: any) => pr.id === planSelection(p).monthly)) : ''" :disabled="!isOwner() || !!stripeCatalog?.error" :aria-label="`Prix Stripe mensuel ${p.name}`" required>
                    <option value="" disabled>Choisir…</option>
                    <option v-if="planSelection(p).monthly && !stripeOptions('month').some((pr: any) => pr.id === planSelection(p).monthly)" :value="planSelection(p).monthly" disabled>{{ planSelection(p).monthly }} — archivé ou introuvable dans Stripe</option>
                    <option v-for="pr in stripeOptions('month')" :key="pr.id" :value="pr.id">{{ priceOptionLabel(pr) }}</option>
                  </select>
                </label>
                <label>Prix Stripe annuel
                  <select v-model="planSelection(p).yearly" :title="stripeOptions('year').find((pr: any) => pr.id === planSelection(p).yearly) ? priceOptionLabel(stripeOptions('year').find((pr: any) => pr.id === planSelection(p).yearly)) : ''" :disabled="!isOwner() || !!stripeCatalog?.error" :aria-label="`Prix Stripe annuel ${p.name}`" required>
                    <option value="" disabled>Choisir…</option>
                    <option v-if="planSelection(p).yearly && !stripeOptions('year').some((pr: any) => pr.id === planSelection(p).yearly)" :value="planSelection(p).yearly" disabled>{{ planSelection(p).yearly }} — archivé ou introuvable dans Stripe</option>
                    <option v-for="pr in stripeOptions('year')" :key="pr.id" :value="pr.id">{{ priceOptionLabel(pr) }}</option>
                  </select>
                </label>
                <span :class="$style.detail">{{ euros(p.priceMonthlyCents) }} TTC/mois · {{ euros(p.priceYearlyCents) }} TTC/an — derniers prix connus affichés publiquement<template v-if="pricedPlan(p.code)?.stripePriceSource === 'environnement'"> · sélection actuelle : secours variables d’environnement, enregistrez pour la figer en base</template><template v-else-if="pricedPlan(p.code)?.stripePriceSource === 'aucun'"> · aucun prix Stripe sélectionné : le Checkout de ce plan est refusé tant qu’un prix n’est pas choisi</template></span>
                <span v-if="selectionStatus(p.code, 'mensuel')?.status === 'archive' || selectionStatus(p.code, 'annuel')?.status === 'archive'" :class="$style.error" role="alert">⚠ Prix sélectionné archivé ou introuvable dans Stripe : derniers prix connus conservés publiquement, choisissez un prix actif.</span>
                <span :class="$style.detail" v-if="selectionStatus(p.code, 'mensuel')?.productUrl"><a :href="selectionStatus(p.code, 'mensuel').productUrl" target="_blank" rel="noopener noreferrer">Modifier ce produit dans Stripe ↗</a></span>
              </template>
              <label>Projets max (vide = illimité)<input v-model.number="p.maxCloudProjects" type="number" min="0" :disabled="isReadonly()" /></label>
              <label>Historique max (vide = illimité)<input v-model.number="p.maxHistoryVersions" type="number" min="0" :disabled="isReadonly()" /></label>
              <button :class="$style.primary" :disabled="isReadonly()">Enregistrer les modifications</button>
            </form>
          </div>
          <p :class="$style.muted">Prix <strong>Stripe</strong> choisis par le propriétaire dans les listes déroulantes (prix actifs récurrents listés depuis l’API Stripe{{ stripeCatalog?.mode === 'dev' ? ', double de démonstration local' : stripeCatalog?.mode ? `, mode ${stripeCatalog.mode}` : '' }}) : l’ID sélectionné et son montant TTC sont persistés en base, home, page Abonnements, dashboard client et Checkout Stripe les reflètent immédiatement. Aucune création ni modification de prix depuis l’application : créez ou archivez les prix dans Stripe, puis sélectionnez-les ici. Les abonnements déjà en cours conservent leur prix jusqu’à un changement d’offre ou une nouvelle souscription.{{ isOwner() ? '' : ' Votre rôle peut consulter ces prix, seul le propriétaire les modifie (refus serveur).' }}</p>
          <p><a :href="stripeCatalog?.dashboardUrl ?? 'https://dashboard.stripe.com/products'" target="_blank" rel="noopener noreferrer" data-stripe-products-link>Ouvrir les produits et prix dans Stripe{{ stripeCatalog?.mode && stripeCatalog.mode !== 'dev' ? ` (mode ${stripeCatalog.mode})` : '' }} ↗</a></p>
          <p v-if="stripeCatalog?.error" :class="$style.error" role="alert">{{ stripeCatalog.error }}</p>
        </section>
        <section v-else-if="tab === 'promos'" :class="$style.flatSection">
          <PromoCodesPanel :promos="promos" :users="users" :read-only="isReadonly()"
            @create="act(() => $fetch('/api/admin/promo-codes', { method: 'POST', body: $event }), 'Code promo créé et synchronisé dans Stripe.', 'Création du code promo en cours…')"
            @toggle="act(() => $fetch(`/api/admin/promo-codes/${$event.id}`, { method: 'PATCH', body: { isActive: $event.status !== 'actif' } }), 'Code promo mis à jour dans l’application et dans Stripe.', 'Mise à jour du code promo en cours…')"
            @cancel="confirmAct(`Annuler définitivement le code ${$event.code} ? Il sera aussi désactivé dans Stripe.`, () => $fetch(`/api/admin/promo-codes/${$event.id}/cancel`, { method: 'POST' }), 'Code promo annulé dans l’application et dans Stripe.', 'Annulation du code promo en cours…')" />
        </section>
        <section v-else-if="tab === 'flags'" :class="$style.flatSection">
          <FeatureFlagsPanel :flags="flags" :plans="plans" :read-only="isReadonly()"
            @save="act(() => $fetch('/api/admin/feature-flags', { method: 'PUT', body: $event }), 'Feature flag enregistré.', 'Enregistrement du feature flag en cours…')"
            @toggle="act(() => $fetch(`/api/admin/feature-flags/${$event.key}`, { method: 'PATCH', body: { enabledGlobally: !($event.enabledGlobally || $event.enabledForPlans) } }), 'Feature flag mis à jour.', 'Mise à jour du feature flag en cours…')"
            @remove="confirmAct(`Supprimer le feature flag ${$event.key} ? La fonctionnalité reviendra à son comportement par défaut.`, () => $fetch(`/api/admin/feature-flags/${$event.key}`, { method: 'DELETE' }), 'Feature flag supprimé.', 'Suppression du feature flag en cours…')" />
        </section>
        <section v-else-if="tab === 'projects'" :class="$style.flatSection">
          <div :class="$style.card">
            <h3 :class="$style.mobileTitle">Projets</h3>
            <ul :class="$style.list">
              <li v-for="p in projects" :key="p.id">
                <div>
                  <strong>{{ p.name }}</strong>
                  <p>{{ p.ownerEmail }} · modifié le {{ date(p.updatedAt) }}</p>
                  <p v-if="projectDetail === p.id" :id="'details-projet-' + p.id">
                    Projet #{{ p.id }}<template v-if="p.classId"> · classe #{{ p.classId }}</template>
                    · {{ accessNames[p.visibility] ?? p.visibility }} · dernière modification le {{ new Date(p.updatedAt).toLocaleString('fr-FR') }}
                  </p>
                </div>
                <span :class="$style.status" :data-state="p.classId ? 'classe' : p.visibility">{{ p.classId ? 'Classe' : accessNames[p.visibility] ?? p.visibility }}</span>
                <button type="button" :class="$style.secondary" :aria-expanded="projectDetail === p.id"
                  :aria-controls="'details-projet-' + p.id" :aria-label="(projectDetail === p.id ? 'Masquer les détails de ' : 'Voir les détails de ') + p.name"
                  @click="projectDetail = projectDetail === p.id ? null : p.id">{{ projectDetail === p.id ? 'Masquer' : 'Voir' }}</button>
              </li>
            </ul>
            <p v-if="!projects.length">Aucun projet cloud pour le moment.</p>
          </div>
        </section>
        <section v-else-if="tab === 'support'" :class="$style.flatSection">
          <ModerationPanel :initial-query="moderationQuery" :plan-label="planLabel" :role-names="roleNames" :users="support?.users ?? []" :history="support?.history ?? []"
            :actor-id="session.user.id" :actor-role="session.adminRole" :read-only="isReadonly()"
            @suspend="act(() => $fetch(`/api/admin/users/${$event.userId}/suspend`, { method: 'POST', body: { reason: $event.reason, durationDays: $event.durationDays } }), 'Compte suspendu, motif et durée journalisés.', 'Suspension du compte en cours…')"
            @reactivate="act(() => $fetch(`/api/admin/users/${$event.userId}/reactivate`, { method: 'POST', body: { reason: $event.reason } }), 'Compte réactivé, motif journalisé.', 'Réactivation du compte en cours…')" />
        </section>
        <section v-else-if="tab === 'admins'" :class="$style.flatSection">
          <p :class="$style.notice">Seul le propriétaire peut désigner ou révoquer un super admin. Les administrateurs désignés ne peuvent ni modifier leurs propres droits ni retirer ceux du propriétaire. Son accès est non révocable.</p>
          <div :class="$style.card">
            <div>
              <h3>Personnes ayant accès à l’administration</h3>
              <p>{{ admins.length }} accès · rôle de chacun</p>
            </div>
            <ul :class="$style.list">
              <li v-for="a in admins" :key="a.id">
                <div :class="$style.identity">
                  <span :class="$style.avatar" :data-owner="a.isOwner" aria-hidden="true">{{ initials(a.displayName) }}</span>
                  <div>
                    <strong>{{ a.displayName }} · {{ roleNames[a.role] ?? a.role }}</strong>
                    <p>{{ a.email }}{{ a.cognitoGroup ? ` · groupe Cognito « ${a.cognitoGroup} »` : '' }}{{ a.isOwner ? ' · non révocable' : '' }}</p>
                  </div>
                </div>
                <span :class="$style.status" data-state="actif">Actif</span>
                <button v-if="!a.isOwner && isOwner()" type="button" :class="$style.small"
                  @click="act(() => $fetch(`/api/admin/admins/${a.userId}`, { method: 'DELETE' }), 'Administrateur révoqué et retiré du groupe Cognito du même nom.', 'Retrait du rôle en cours…')">Révoquer</button>
              </li>
            </ul>
          </div>
          <div :class="[$style.permissions, isOwner() && $style.owner]">
            <form v-if="isOwner()" :class="$style.card" @submit.prevent="act(() => $fetch('/api/admin/admins', { method: 'POST', body: designate }), 'Administrateur désigné et ajouté au groupe Cognito du même nom.', 'Ajout du rôle en cours…')">
              <div>
                <h3>Désigner un administrateur</h3>
                <p>Choisissez un compte existant et précisez ses droits. La double authentification est obligatoire.</p>
              </div>
              <div :class="$style.toolbar">
                <label>Compte de la personne à désigner
                  <select v-model.number="designate.userId" required>
                    <option :value="0" disabled>Choisir un utilisateur</option>
                    <option v-for="u in users" :key="u.id" :value="u.id">{{ u.email }}</option>
                  </select>
                </label>
                <label>Rôle accordé
                  <select v-model="designate.role">
                    <option value="super_admin">Super admin</option>
                    <option value="super_admin_readonly">Super admin Readonly</option>
                    <option value="support">Support</option>
                    <option value="finance">Finance</option>
                  </select>
                </label>
                <button :class="$style.primary">Désigner</button>
              </div>
            </form>
            <div :class="$style.card">
              <div>
                <h3>Matrice de permissions par rôle</h3>
                <p>Le propriétaire a tous les droits. Super admin Readonly : tout le dashboard en lecture seule, éditeurs de pages légales compris.</p>
              </div>
              <ul :class="$style.list">
                <li v-for="[label, cap] in permissionRows" :key="cap">
                  <strong>{{ label }}</strong>
                  <div :class="$style.roles">
                    <template v-if="delegatedRoles.some(role => canAdmin(role, cap))">
                      <span v-for="role in delegatedRoles" :key="role">{{ roleNames[role] }} {{ canAdmin(role, cap) ? '✓' : '—' }}</span>
                    </template>
                    <span v-else>Propriétaire seul</span>
                  </div>
                </li>
              </ul>
              <p>Sur Cognito, attribuer un rôle ajoute la personne au groupe Cognito du même nom. La révocation la retire du groupe et prend effet à sa prochaine connexion. En cas d’échec, le rôle reste inchangé et l’erreur est journalisée.</p>
            </div>
          </div>
        </section>
        <section v-else-if="tab === 'audit'" :class="$style.flatSection">
          <div :class="$style.auditTools">
            <label><span :class="$style.mobileTitle">Filtre</span>
              <input v-model="auditFilter" type="search" placeholder="Filtrer par type d’action…" aria-label="Filtrer le journal d’audit" />
            </label>
            <select v-model="auditGroup" :class="$style.auditSelect" aria-label="Catégorie d’action">
              <option v-for="group in auditGroups" :key="group">{{ group }}</option>
            </select>
          </div>
          <div :class="$style.filters">
            <button v-for="group in auditGroups" :key="group" type="button" :aria-pressed="auditGroup === group"
              @click="auditGroup = group">{{ group }}</button>
          </div>
          <div :class="$style.card">
            <h3 :class="$style.mobileTitle">Entrées récentes</h3>
            <ul :class="$style.list">
              <li v-for="e in filteredAudit" :key="e.id">
                <div :class="$style.identity">
                  <span :class="$style.avatar" aria-hidden="true">{{ initials(e.actorEmail) }}</span>
                  <div>
                    <strong>{{ e.actorEmail }} · {{ auditLabels[e.action] ?? e.action }}</strong>
                    <p>{{ roleNames[e.actorRole] ?? e.actorRole }} · {{ e.targetType }} {{ e.targetId }} <span v-if="auditLabels[e.action]">· <code>{{ e.action }}</code></span></p>
                  </div>
                </div>
                <span :class="$style.status">{{ category(e.action) }}</span>
                <time :datetime="e.createdAt">{{ new Date(e.createdAt).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) }}</time>
              </li>
            </ul>
            <p v-if="!filteredAudit.length">Aucune action à afficher.</p>
          </div>
        </section>
        <template v-for="[key, label, slug, publicPath] in legalTabs" :key="key">
          <LegalPageEditorPanel v-if="tab === key && (isOwner() || isReadonly())" :slug="slug" :label="label.replace(' (éditeur)', '')" :public-path="publicPath" :read-only="isReadonly()" />
        </template>
        <section v-if="tab === 'settings'" :class="$style.flatSection">
          <form :class="[$style.card, $style.settings]" @submit.prevent="act(() => $fetch('/api/admin/settings', { method: 'PUT', body: { trialDays: trialForm.trialDays } }), 'Jours d’essai enregistrés : home, abonnements, dashboard et Checkout Stripe suivent.', 'Enregistrement des jours d’essai en cours…')">
            <h3>Réglages généraux</h3>
            <div>
              <strong>Essai gratuit des plans payants</strong>
              <p>{{ isOwner() ? 'La durée enregistrée ici est prioritaire sur les variables d’environnement.' : 'Seul le propriétaire peut modifier la durée d’essai.' }}</p>
            </div>
            <label>Jours d’essai (0 = aucun essai)<input v-model.number="trialForm.trialDays" type="number" min="0" max="90" step="1" :disabled="!isOwner()" /></label>
            <span v-if="pricing">Valeur effective : {{ pricing.trialDays }} jour(s) — source : {{ pricing.trialSource === 'base' ? 'base de données (ce réglage)' : 'variable d’environnement NUXT_STRIPE_TRIAL_DAYS (secours, rien d’enregistré)' }}. Prix : source {{ pricing.pricesSource === 'base' ? 'base de données' : 'valeurs proposées' }}.</span>
            <button :class="$style.primary" :disabled="!isOwner()">Enregistrer les jours d’essai</button>
          </form>
          <div :class="$style.card">
            <h3>Facturation</h3>
            <p>Les tarifs Stripe se sélectionnent dans « Plans &amp; prix ». Les paramètres de déploiement définissent l’émetteur des factures et le code TVA Abby.</p>
            <p>Les inscriptions, les relances de paiement et le mode maintenance dépendent aussi de la configuration du serveur.</p>
            <button v-if="tabKeys.includes('flags')" type="button" :class="$style.primary" @click="openTab('flags')">Ouvrir les feature flags</button>
          </div>
        </section>
      </div>
      <dialog v-if="confirmation" ref="dialog" :class="$style.dialog" aria-labelledby="admin-confirm-title"
        aria-describedby="admin-confirm-message" @cancel.prevent="finishConfirmation(false)">
        <div :class="$style.flatSection">
          <span :class="$style.status">Super admin — accès restreint</span>
          <h2 id="admin-confirm-title">Confirmation d’action super admin</h2>
          <p id="admin-confirm-message">{{ confirmation.message }}</p>
          <p :class="$style.muted">Cette action sera inscrite au journal d’audit au nom de {{ session.user.displayName }}.</p>
          <div :class="$style.toolbar">
            <button type="button" :class="$style.primary" @click="finishConfirmation(true)">Confirmer</button>
            <button type="button" autofocus :class="$style.secondary" @click="finishConfirmation(false)">Annuler</button>
          </div>
        </div>
      </dialog>
      <nav :class="$style.bottomBar" aria-label="Sections principales">
        <button v-for="[key, label] in shortcuts" :key="key" type="button"
          :aria-current="tab === key ? 'page' : activeShortcut === key ? 'location' : undefined"
          @click="openTab(key)"><span aria-hidden="true" :data-icon="key" />{{ label }}</button>
      </nav>
    </div>
    <AdminActionLoader :label="pendingLabel" />
  </SaasShell>
</template>
<style module>
.initialLoading { display: grid; justify-items: center; gap: 16px; padding: 72px 16px; font-size: 15px; color: var(--abs-muted); }
.initialLoading::before {
  content: '';
  width: 36px;
  height: 36px;
  border: 4px solid var(--abs-amber-bg);
  border-top-color: var(--abs-amber);
  border-radius: 50%;
  animation: initialSpin .8s linear infinite;
}
@keyframes initialSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .initialLoading::before { animation: none; } }
.layout {
  --admin-gap: 24px;
  --admin-ink: light-dark(#475569, #cbd5e1);
  --admin-positive: light-dark(#15803d, #4ade80);
  --admin-accent: light-dark(#92400e, #fbbf24);
  --admin-tint: light-dark(#fef3c7, #451a03);
  --admin-bar: light-dark(#fde68a, #78350f);
  --admin-input-line: light-dark(#cbd5e1, var(--abs-line));
  --admin-primary: var(--abs-brand);
  --admin-padding: 28px;
  --admin-radius: 10px;
  display: grid;
  --admin-sidebar: 264px;
  grid-template-columns: var(--admin-sidebar) minmax(0, 1fr);
  align-items: start;
  font-size: 14px;
  line-height: 1.4;
}
.side {
  display: grid;
  gap: 6px;
  background: var(--abs-sidebar-admin);
  padding: 28px 20px;
}
.side button {
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  padding: 10px 14px;
  border-radius: 10px;
  color: var(--admin-ink);
  font-weight: 500;
}
.layout :is(h2, h3, h4) { letter-spacing: normal; }
.side button:hover { background: var(--admin-bar); }
.side button[data-active="true"] { background: var(--abs-amber); color: var(--abs-on-accent); font-weight: 600; }
.sideGroup { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--abs-amber-soft); margin-top: 16px; }
.sideGroup:first-child { margin-top: 0; }
.badge, .demo, .status, .plan {
  border-radius: 999px;
  padding: 4px 10px;
  background: var(--admin-tint);
  color: var(--admin-accent);
  font-size: 11px;
  font-weight: 600;
  justify-self: start;
}
.badge { margin-left: auto; background: light-dark(#fde68a, #451a03); }
.content, .flatSection, .card {
  display: grid;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--admin-gap);
  align-content: start;
}
.content { padding: 40px; overflow-wrap: anywhere; }
.heading { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
.heading h2 { font-size: 30px; line-height: 42px; font-weight: 800; }
.heading p { width: 100%; line-height: 20px; color: var(--abs-muted); }
.heading p::first-letter { text-transform: uppercase; }
.demo { line-height: 15px; color: var(--admin-ink); background: light-dark(var(--abs-line), #1b2740); }
.card { gap: 16px; border: 1px solid var(--abs-line); border-radius: 16px; padding: var(--admin-padding); background: var(--abs-surface); }
.card h3, .dialog h3 { font-weight: 700; font-size: 17px; }
.card p, .muted, .detail, .settings > span { color: var(--abs-muted); font-size: 13px; }
.error, .info { padding: 14px 20px; font-size: 14px; }
.error { color: light-dark(#b91c1c, var(--abs-danger)); background: var(--abs-danger-bg); }
.info { background: var(--abs-accent-bg); color: var(--abs-accent-soft); }
.notice { padding: 20px; border: 1px solid var(--admin-bar); border-radius: 16px; line-height: 20px; background: var(--admin-tint); color: var(--admin-accent); }
.flatSection a { color: var(--abs-accent-soft); text-decoration: underline; }
.list { display: grid; list-style: none; margin: 0; padding: 0; }
.list li { display: flex; align-items: center; gap: 16px; padding: 30px 0; }
.list li + li { border-top: 1px solid var(--abs-line); }
.list li:first-child { padding-top: 14px; }
.list li:last-child { padding-bottom: 14px; }
.list li > :first-child { flex: 1; min-width: 0; }
.list strong, .settings strong { font-weight: 600; }
.list p { margin-top: 2px; }
.list time { color: var(--abs-muted); font-size: 13px; }
.status[data-state="prive"] { color: var(--abs-muted); background: var(--abs-surface-2); }
.status::first-letter { text-transform: uppercase; }
.status:is([data-state="actif"], [data-state="payee"], [data-state="rapprochee"]) { color: var(--admin-positive); background: var(--abs-success-bg); }
.status:is([data-state="suspendu"], [data-state="impaye"]) { color: light-dark(#b91c1c, var(--abs-danger)); background: var(--abs-danger-bg); }
.plan { background: light-dark(#e0f2f2, var(--abs-accent-bg)); color: var(--abs-accent-soft); }
.toolbar, .roles, .filters { display: flex; gap: 12px; align-items: end; }
.roles, .filters { flex-wrap: wrap; color: var(--abs-muted); font-size: 13px; }
.filters { display: none; }
.permissions { display: grid; align-items: start; gap: var(--admin-gap); grid-template-columns: minmax(0, 1fr); }
.permissions.owner { grid-template-columns: minmax(310px, 39.25%) minmax(0, 1fr); }
.permissions .toolbar { flex-direction: column; align-items: stretch; gap: 16px; }
.permissions form { margin-top: 56px; padding-left: 72px; }
.permissions li { padding-block: 14px; }
.permissions .roles { font-size: 12px; }
.permissions p { margin-top: 4px; }
.permissions form > div > p { line-height: 1.5; }
.permissions .roles span { white-space: nowrap; }
.auditTools { display: grid; grid-template-columns: minmax(0, 1fr) 46%; gap: 12px; align-items: end; }
.auditTools, .toolbar:has(.exportUsers) { padding-top: 23px; }
.filters button { color: var(--abs-muted); padding: 7px 12px; background: var(--abs-surface-2); border-radius: 999px; }
.filters button[aria-pressed="true"] { color: var(--admin-accent); background: var(--admin-tint); font-weight: 600; }
.toolbar > label { flex: 1; }
.flatSection label { display: grid; gap: 6px; min-width: 0; color: var(--abs-muted); font-size: 12px; font-weight: 600; }
.flatSection input, .flatSection select, .primary, .secondary, .small {
  min-width: 0;
  max-width: 100%;
  min-height: 44px;
  padding: 11px 14px;
  color: var(--abs-text);
  border: 1px solid var(--admin-input-line);
  border-radius: 8px;
  background: var(--abs-surface);
  font: 400 14px/1.4 var(--abs-font);
}
.flatSection input, .flatSection select { width: 100%; text-overflow: ellipsis; }
.primary, .secondary, .small { padding-inline: 20px; border-radius: var(--admin-radius); font-weight: 600; }
.primary { background: var(--admin-primary); color: var(--abs-on-accent); border-color: transparent; }
.primary:disabled { background: var(--abs-surface-2); color: var(--abs-muted); }
.small { font-size: 11px; padding: 5px 10px; min-height: 28px; justify-self: start; }
:is(.primary, .secondary, .small):hover:not(:disabled) { filter: brightness(.92); }
.exportUsers { display: inline-flex; gap: 8px; align-items: center; justify-content: center; min-width: 129px; }
.exportUsers i { font-size: 16px; color: var(--admin-positive); }
.plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--admin-gap); }
.planForm { display: flex; flex-direction: column; min-width: 0; }
@media (min-width: 1071px) {
  .plans { align-items: start; }
  .planForm { min-height: 580px; }
  .planForm[data-plan="decouverte"] { margin-top: 48px; }
  .planForm[data-plan="classe_pro"] { margin-top: 96px; }
}
.planForm[data-plan="maker"] { border-color: var(--abs-teal); box-shadow: inset 0 0 0 1px var(--abs-teal); }
.planForm .primary { margin-top: auto; }
.card > .primary { justify-self: start; }
.planForm .primary { align-self: stretch; }
.list .userRow, .userHead {
  display: grid;
  grid-template-columns: minmax(0, 216fr) minmax(0, 150fr) minmax(0, 190fr) minmax(0, 110fr) minmax(0, 300fr);
  gap: 16px;
  padding-inline: 4px;
  font-size: 13px;
}
.userRow .identity { align-items: center; }
.list .userRow .identity p { margin-top: 0; }
.userRow .small { justify-self: start; }
.userHead { color: var(--abs-muted); min-height: 18px; font-weight: 700; font-size: 11px; }
.userHead + ul { border-top: 1px solid var(--abs-line); }
.list .userRow, .list .userRow:first-child { padding-block: 28px; }
.list .userRow:last-child { padding-bottom: 12px; }
.settings > div, .settings > label { padding-bottom: 12px; border-bottom: 1px solid var(--abs-line); }
.settings > div p { margin-top: 4px; }
.settings + .card { padding-inline-start: 72px; }
.identity { display: flex; gap: 12px; align-items: center; font-size: 14px; }
.identity p { font-size: 12px; }
.avatar { display: grid; place-items: center; flex: none; width: 38px; height: 38px; font-size: 13px; font-weight: 700; border-radius: 50%; background: var(--abs-slate); color: white; }
.avatar[data-owner="true"] { background: var(--abs-amber); }
.dialog {
  inset-inline: var(--admin-sidebar) 0;
  width: min(640px, 100vw - var(--admin-sidebar) - 48px);
  max-width: none;
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 36px;
  color: var(--abs-text);
  background: var(--abs-surface);
  border-radius: 20px;
  border: 0;
  overflow-wrap: anywhere;
  font-size: 15px;
}
.dialog .flatSection { gap: 18px; }
.dialog h2 { font-size: 18px; font-weight: 700; }
.dialog::backdrop { background: rgb(15 23 42 / 45%); }
.mobileTitle, .bottomBar, .burgerButton, .scrim { display: none; }
@media (max-width: 1220px) {
  .content { padding: 24px; }
  .layout { --admin-padding: 20px; --admin-gap: 16px; }
}
@media (max-width: 1070px) {
  .layout { --admin-sidebar: 214px; }
  .side { padding: 16px 8px; }
  .plans, .permissions.owner { grid-template-columns: minmax(0, 1fr); }
  .permissions form, .settings + .card { margin-top: 0; padding-inline-start: var(--admin-padding); }
  .list .userRow, .list .userRow:first-child { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px 0; }
  .list .userRow > .mobileTitle { display: block; margin: 0; }
  .list .userRow :is(.identity p, .plan, .registered) { display: none; }
  .list .userRow .identity { align-items: start; gap: 10px; }
  .list .userRow > .identity { flex: 1 0 100%; }
  .userHead { display: none; }
  .userHead + ul { border: 0; }
  .list li { flex-wrap: wrap; }
  .roles { flex-basis: 100%; }
}
@media (max-width: 760px) {
  .layout {
    --admin-sidebar: 0px;
    --admin-padding: 16px;
    --admin-gap: 14px;
    --admin-primary: var(--abs-amber-strong);
    --admin-input-line: var(--abs-line);
    --admin-radius: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .content { padding: 16px; }
  .heading { flex-direction: column; align-items: flex-start; gap: 4px; }
  .heading h2 { font-size: 24px; line-height: 34px; }
  .heading p { font-size: 13px; line-height: 18px; }
  .notice { padding: 12px 14px; font-size: 13px; line-height: 18px; border: 0; border-radius: 14px; }
  [data-admin-tab="admins"] .demo { display: none; }
  .demo { order: -1; color: var(--admin-accent); background: var(--admin-tint); padding-inline: 9px; }
  .mobileTitle { display: block; }
  .card { gap: 12px; }
  .card h3 { font-size: 16px; }
  .list li { padding: 12px 0; gap: 8px; }
  .list li:first-child, .list .userRow:first-child { padding-top: 0; }
  .list li:last-child { padding-bottom: 0; }
  .list li > :first-child { flex: 1 0 100%; }
  .avatar { width: 38px; height: 38px; color: var(--admin-accent); background: var(--admin-tint); }
  .small { min-height: 30px; background: var(--admin-tint); color: var(--admin-accent); border-color: transparent; border-radius: 999px; }
  .toolbar { flex-direction: column; align-items: stretch; gap: 14px; }
  .auditTools, .toolbar:has(.exportUsers) { grid-template-columns: minmax(0, 1fr); padding-top: 0; }
  .auditSelect { display: none; }
  .filters { display: flex; gap: 8px; }
  .permissions .roles { flex-basis: 100%; }
  .userRow .small { font-size: 12px; min-height: 29px; }
  .secondary.exportUsers, [data-admin-tab="projects"] .secondary { min-height: 48px; }
  .flatSection input, .flatSection select { border-radius: 12px; }
  .primary, .secondary { min-height: 46px; }
  .card > .primary { width: 100%; }
  .planForm { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .planForm > :not(label) { grid-column: 1 / -1; }
  .planForm[data-plan="maker"] { box-shadow: none; border-color: var(--abs-line); }
  .dialog { width: calc(100vw - 32px); padding: 16px; border-radius: 16px; border: 1px solid var(--abs-line); }
  .dialog .flatSection { gap: 12px; }
  .dialog .toolbar { gap: 12px; }
  .dialog h2 { font-size: 16px; }
  .dialog p { font-size: 13px; }
  .dialog .muted { padding-top: 12px; border-top: 1px solid var(--abs-line); }
  .side { display: none; }
  .burgerButton {
    display: grid;
    place-items: center;
    position: absolute;
    top: 40px;
    right: 4px;
    z-index: 62;
    width: 44px;
    height: 44px;
    color: var(--abs-text);
  }
  .burgerButton[aria-expanded="true"] { position: fixed; background: var(--abs-surface); border-radius: 12px; }
  .scrim { display: block; position: fixed; inset: 0; z-index: 60; background: rgba(15, 23, 42, .34); }
  .side.navSheet {
    display: grid;
    position: fixed;
    inset: 90px 14px auto auto;
    width: min(356px, 100vw - 28px);
    z-index: 61;
    max-height: calc(100dvh - 104px - env(safe-area-inset-bottom));
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--abs-line);
    border-radius: 16px;
    padding: 14px;
    box-shadow: var(--abs-shadow);
  }
  .bottomBar {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    gap: 4px;
    position: fixed;
    inset: auto 0 0;
    z-index: 59;
    background: light-dark(#fff7ed, #292524);
    border-top: 1px solid var(--abs-line);
    padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
  }
  .bottomBar button {
    display: grid;
    justify-items: center;
    gap: 2px;
    color: var(--abs-muted);
    font-size: 10px;
    line-height: 14px;
    font-weight: 500;
    padding: 6px 4px;
    border-radius: 12px;
  }
  .bottomBar button[aria-current] { color: var(--admin-accent); background: var(--admin-tint); font-weight: 700; }
  .bottomBar span { font-weight: 700; font-size: 16px; line-height: 22px; }
  .bottomBar [data-icon="kpi"]::before { content: '⌂'; }
  .bottomBar [data-icon="users"]::before { content: '👥'; }
  .bottomBar [data-icon="subscriptions"]::before { content: '💳'; }
  .bottomBar [data-icon="support"]::before { content: '🎧'; }
}
@media (max-width: 360px) {
  .bottomBar button { padding-inline: 0; font-size: 9px; }
  .plans .planForm { grid-template-columns: minmax(0, 1fr); }
}
</style>
