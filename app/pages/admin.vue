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
    ...legalTabs.map(([key, label]) => [key, label, 'legal_consult'] as const),
    ['support', 'Support & modération', 'support'],
    ['admins', 'Super admins & rôles'],
    ['audit', 'Journal d’audit', 'audit'],
    ['settings', 'Paramètres plateforme', 'plans'],
  ]],
]
const groups = computed(() => sections
  .map(([group, items]) => [group, items.filter(([, , cap]) => !cap || canAdmin(session.value?.adminRole, cap))] as const)
  .filter(([, items]) => items.length))
const tabKeys = computed(() => groups.value.flatMap(([, items]) => items.map(([key]) => key)))
const quickLinks = [
  ['kpi', 'Vue d’ensemble'], ['users', 'Utilisateurs'], ['subscriptions', 'Paiements'], ['support', 'Support'],
] as const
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

// Les deux graphiques s'appuient sur les mêmes abonnements actifs que le serveur.
const breakdown = computed(() => {
  const entries = Object.entries<number>(kpi.value?.byPlan ?? {})
  const total = entries.reduce((sum, [, count]) => sum + count, 0)
  const max = Math.max(1, ...entries.map(([, count]) => count))
  let end = 0
  return entries.map(([code, count], i) => {
    const start = end
    const color = ['var(--abs-teal)', 'var(--abs-amber)', 'var(--abs-block-math)'][i % 3]
    end += total ? 100 * count / total : 0
    return {
      code, label: plans.value.find(plan => plan.code === code)?.name ?? code, count, color,
      height: 100 * count / max + '%', segment: `${color} ${start}% ${end}%`,
    }
  })
})
const donutFill = computed(() => breakdown.value.some(item => item.count)
  ? `conic-gradient(${breakdown.value.map(item => item.segment).join(', ')})`
  : 'var(--abs-line)')
function exportKpi() {
  if (!kpi.value) return
  const rows = [
    ['Indicateur', 'Valeur'], ['Comptes', kpi.value.users],
    ['Projets', kpi.value.projects], ['MRR centimes', kpi.value.mrrCents],
  ]
  const csv = rows.map(row => row.join(';')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  link.download = 'kpi-admin.csv'
  link.click()
  URL.revokeObjectURL(link.href)
}
const filteredUsers = () => users.value.filter(u => !search.value || `${u.displayName} ${u.email} ${u.planCode} ${u.status}`.toLowerCase().includes(search.value.toLowerCase()))
const filteredAudit = () => auditEntries.value.filter(e => !auditFilter.value || e.action.includes(auditFilter.value))
const confirmAct = (message: string, fn: () => Promise<any>, done: string, pendingLabel?: string) => { if (window.confirm(message)) act(fn, done, pendingLabel) }
// Loader plein écran (SPEC-88) : toute action d'administration passant
// par act() affiche l'overlay avec son libellé, bloque les interactions
// (overlay + inert + garde anti-double-soumission) et disparaît en
// succès comme en erreur (finally), rechargement des données inclus.
const pendingLabel = ref('')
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
  }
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
  <SaasShell admin site-footer title="Administration de la plateforme" :subtitle="session ? `${session.user.displayName} · ${session.adminRole}` : 'Chargement…'" :display-name="session?.user.displayName">
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info">{{ info }}</p>
    <p v-if="isReadonly()" :class="$style.info" role="note">Super admin Readonly : accès en lecture seule à tout le dashboard administrateur. Aucune fonction d’écriture n’est accessible (refus serveur sur toutes les routes d’écriture).</p>
    <div v-if="session?.adminRole && session?.totpEnabled" :class="$style.layout" :aria-busy="!!pendingLabel" :inert="!!pendingLabel || undefined">
      <button ref="menuButton" type="button" :class="$style.burgerButton" aria-controls="admin-sections"
        :aria-expanded="mobileNavOpen" :aria-label="mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'"
        @click="toggleMobileNav" @keydown.esc="closeMobileNav">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path :d="mobileNavOpen ? 'M6 6l12 12M6 18L18 6' : 'M3 5h18M3 12h18M3 19h18'" />
        </svg>
      </button>
      <div v-if="mobileNavOpen" :class="$style.scrim" aria-hidden="true" @click="closeMobileNav" />
      <nav id="admin-sections" ref="menu" :class="[$style.side, mobileNavOpen && $style.navSheet]"
        aria-label="Sections administration" @keydown.esc="closeMobileNav">
        <template v-for="[group, items] in groups" :key="group">
          <h4 :class="$style.sideGroup">{{ group }}</h4>
          <button v-for="[key, label] in items" :key="key" type="button" :data-active="tab === key" :aria-current="tab === key ? 'page' : undefined" @click="openTab(key)">{{ label }}<span v-if="key === 'subscriptions' && kpi?.unpaid" :class="$style.badge">{{ kpi.unpaid }}</span><span v-if="key === 'support' && support?.suspended?.length" :class="$style.badge">{{ support.suspended.length }}</span></button>
        </template>
      </nav>
      <div :class="$style.content" :data-admin-tab="tab">
        <div v-if="tab === 'kpi'" :class="$style.grid">
          <SaasCard title="Inscrits"><p :class="$style.big">{{ kpi?.users ?? '—' }}</p></SaasCard>
          <SaasCard title="Abonnés actifs"><p :class="$style.big">{{ kpi?.subscriptions ?? '—' }}</p></SaasCard>
          <SaasCard title="MRR"><p :class="$style.big">{{ kpi ? euros(kpi.mrrCents) : '—' }}</p></SaasCard>
          <SaasCard title="Essais / impayés"><p :class="$style.big">{{ kpi?.trials ?? 0 }} / {{ kpi?.unpaid ?? 0 }}</p></SaasCard>
          <SaasCard title="Revenus encaissés"><p :class="$style.big">{{ kpi ? euros(kpi.revenueCents ?? 0) : '—' }}</p></SaasCard>
          <SaasCard title="Factures Abby en attente"><p :class="$style.big">{{ kpi?.pendingAbby ?? 0 }}</p><button v-if="!isReadonly()" type="button" @click="act(() => $fetch('/api/admin/billing/retry-abby', { method: 'POST' }), 'Reprise Abby lancée.', 'Relance de l’émission Abby en cours…')">Relancer l’émission Abby</button></SaasCard>
          <SaasCard title="Projets cloud"><p :class="$style.big">{{ kpi?.projects ?? '—' }}</p></SaasCard>
          <SaasCard title="Par plan"><p v-for="(n, code) in kpi?.byPlan" :key="code">{{ code }} : {{ n }}</p></SaasCard>
        </div>
        <div v-if="tab === 'kpi' && kpi" :class="$style.charts">
          <section :class="$style.chartCard">
            <h2>Abonnés par plan</h2>
            <div :class="$style.bars">
              <div v-for="item in breakdown" :key="item.code" :class="$style.barCol">
                <strong>{{ item.count }}</strong>
                <div :class="$style.track" aria-hidden="true">
                  <i :style="{ height: item.height, background: item.color }" />
                </div>
                <small>{{ item.label }}</small>
              </div>
            </div>
          </section>
          <section :class="$style.chartCard">
            <h2>Répartition des abonnements</h2>
            <div :class="$style.donut" :style="{ background: donutFill }">
              <strong>{{ kpi.subscriptions }}</strong>
              <span>abonnements</span>
            </div>
            <button type="button" :class="$style.exportBtn" @click="exportKpi">Exporter CSV</button>
          </section>
        </div>
        <section v-if="tab === 'users'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Utilisateurs & clients</h2>
          <input v-model="search" :class="$style.search" placeholder="Rechercher un utilisateur…" aria-label="Rechercher un utilisateur" /><ul :class="$style.list"><li v-for="u in filteredUsers()" :key="u.id"><strong>{{ u.displayName }}</strong><span>{{ u.email }} · {{ u.planCode }} · {{ u.status }}{{ u.adminRole ? ` · ${u.adminRole}` : '' }}</span>
            <button type="button" @click="openTab('support')">Modérer…</button></li></ul>
        </section>
        <section v-else-if="tab === 'subscriptions'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Abonnements & paiements</h2>
          <ul :class="$style.list"><li v-for="s in subs?.subscriptions" :key="s.id"><strong>{{ s.email }}</strong><span>{{ s.planCode }} · {{ s.status }} · {{ s.billingPeriod }}</span></li></ul>
          <h3>Factures et avoirs</h3>
          <ul :class="$style.list"><li v-for="i in subs?.invoices" :key="i.id"><strong>{{ i.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ i.id }}</strong><span>{{ euros(i.amountCents) }} · {{ i.status }}<template v-if="i.abbyLastError"> · {{ i.abbyLastError }}</template></span></li></ul>
        </section>
        <section v-else-if="tab === 'plans'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Plans & prix</h2>
          <p :class="$style.muted">Prix <strong>Stripe</strong> choisis par le propriétaire dans les listes déroulantes (prix actifs récurrents listés depuis l’API Stripe{{ stripeCatalog?.mode === 'dev' ? ', double de démonstration local' : stripeCatalog?.mode ? `, mode ${stripeCatalog.mode}` : '' }}) : l’ID sélectionné et son montant TTC sont persistés en base, home, page Abonnements, dashboard client et Checkout Stripe les reflètent immédiatement. Aucune création ni modification de prix depuis l’application : créez ou archivez les prix dans Stripe, puis sélectionnez-les ici. Les abonnements déjà en cours conservent leur prix jusqu’à un changement d’offre ou une nouvelle souscription.{{ isOwner() ? '' : ' Votre rôle peut consulter ces prix, seul le propriétaire les modifie (refus serveur).' }}</p>
          <p><a :href="stripeCatalog?.dashboardUrl ?? 'https://dashboard.stripe.com/products'" target="_blank" rel="noopener noreferrer" data-stripe-products-link>Ouvrir les produits et prix dans Stripe{{ stripeCatalog?.mode && stripeCatalog.mode !== 'dev' ? ` (mode ${stripeCatalog.mode})` : '' }} ↗</a></p>
          <p v-if="stripeCatalog?.error" :class="$style.error" role="alert">{{ stripeCatalog.error }}</p>
          <form v-for="p in plans" :key="p.id" :class="$style.planForm" @submit.prevent="act(() => $fetch(`/api/admin/plans/${p.id}`, { method: 'PATCH', body: isOwner() && p.code !== 'decouverte' ? { stripePriceMonthlyId: planSelection(p).monthly, stripePriceYearlyId: planSelection(p).yearly, maxCloudProjects: p.maxCloudProjects || null, maxHistoryVersions: p.maxHistoryVersions || null } : { maxCloudProjects: p.maxCloudProjects || null, maxHistoryVersions: p.maxHistoryVersions || null } }), 'Plan enregistré : prix Stripe sélectionnés reflétés partout.', `Enregistrement du plan ${p.name} en cours…`)">
            <strong>{{ p.name }}</strong>
            <template v-if="p.code === 'decouverte'">
              <span>0 € TTC — plan gratuit verrouillé, aucun prix Stripe.</span>
            </template>
            <template v-else>
              <label>Prix Stripe mensuel
                <select v-model="planSelection(p).monthly" :title="stripeOptions('month').find((pr: any) => pr.id === planSelection(p).monthly) ? priceOptionLabel(stripeOptions('month').find((pr: any) => pr.id === planSelection(p).monthly)) : ''" :disabled="!isOwner() || !!stripeCatalog?.error" :aria-label="`Prix Stripe mensuel ${p.name}`" required>
                  <option value="" disabled>Choisir un prix mensuel actif…</option>
                  <option v-if="planSelection(p).monthly && !stripeOptions('month').some((pr: any) => pr.id === planSelection(p).monthly)" :value="planSelection(p).monthly" disabled>{{ planSelection(p).monthly }} — archivé ou introuvable dans Stripe</option>
                  <option v-for="pr in stripeOptions('month')" :key="pr.id" :value="pr.id">{{ priceOptionLabel(pr) }}</option>
                </select>
              </label>
              <label>Prix Stripe annuel
                <select v-model="planSelection(p).yearly" :title="stripeOptions('year').find((pr: any) => pr.id === planSelection(p).yearly) ? priceOptionLabel(stripeOptions('year').find((pr: any) => pr.id === planSelection(p).yearly)) : ''" :disabled="!isOwner() || !!stripeCatalog?.error" :aria-label="`Prix Stripe annuel ${p.name}`" required>
                  <option value="" disabled>Choisir un prix annuel actif…</option>
                  <option v-if="planSelection(p).yearly && !stripeOptions('year').some((pr: any) => pr.id === planSelection(p).yearly)" :value="planSelection(p).yearly" disabled>{{ planSelection(p).yearly }} — archivé ou introuvable dans Stripe</option>
                  <option v-for="pr in stripeOptions('year')" :key="pr.id" :value="pr.id">{{ priceOptionLabel(pr) }}</option>
                </select>
              </label>
              <span>{{ euros(p.priceMonthlyCents) }} TTC/mois · {{ euros(p.priceYearlyCents) }} TTC/an — derniers prix connus affichés publiquement<template v-if="pricedPlan(p.code)?.stripePriceSource === 'environnement'"> · sélection actuelle : secours variables d’environnement, enregistrez pour la figer en base</template><template v-else-if="pricedPlan(p.code)?.stripePriceSource === 'aucun'"> · aucun prix Stripe sélectionné : le Checkout de ce plan est refusé tant qu’un prix n’est pas choisi</template></span>
              <span v-if="selectionStatus(p.code, 'mensuel')?.status === 'archive' || selectionStatus(p.code, 'annuel')?.status === 'archive'" :class="$style.error" role="alert">⚠ Prix sélectionné archivé ou introuvable dans Stripe : derniers prix connus conservés publiquement, choisissez un prix actif.</span>
              <span v-if="selectionStatus(p.code, 'mensuel')?.productUrl"><a :href="selectionStatus(p.code, 'mensuel').productUrl" target="_blank" rel="noopener noreferrer">Modifier ce produit dans Stripe ↗</a></span>
            </template>
            <label>Projets max (vide = illimité)<input v-model.number="p.maxCloudProjects" type="number" min="0" :disabled="isReadonly()" /></label>
            <label>Historique max (vide = illimité)<input v-model.number="p.maxHistoryVersions" type="number" min="0" :disabled="isReadonly()" /></label>
            <button :class="$style.primary" :disabled="isReadonly()">Enregistrer les modifications</button>
          </form>
        </section>
        <section v-else-if="tab === 'promos'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Codes promo</h2>
          <PromoCodesPanel :promos="promos" :users="users" :read-only="isReadonly()"
            @create="act(() => $fetch('/api/admin/promo-codes', { method: 'POST', body: $event }), 'Code promo créé et synchronisé dans Stripe.', 'Création du code promo en cours…')"
            @toggle="act(() => $fetch(`/api/admin/promo-codes/${$event.id}`, { method: 'PATCH', body: { isActive: $event.status !== 'actif' } }), 'Code promo mis à jour dans l’application et dans Stripe.', 'Mise à jour du code promo en cours…')"
            @cancel="confirmAct(`Annuler définitivement le code ${$event.code} ? Il sera aussi désactivé dans Stripe.`, () => $fetch(`/api/admin/promo-codes/${$event.id}/cancel`, { method: 'POST' }), 'Code promo annulé dans l’application et dans Stripe.', 'Annulation du code promo en cours…')" />
        </section>
        <section v-else-if="tab === 'flags'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Feature flags</h2>
          <FeatureFlagsPanel :flags="flags" :read-only="isReadonly()"
            @save="act(() => $fetch('/api/admin/feature-flags', { method: 'PUT', body: $event }), 'Feature flag enregistré.', 'Enregistrement du feature flag en cours…')"
            @toggle="act(() => $fetch(`/api/admin/feature-flags/${$event.key}`, { method: 'PATCH', body: { enabledGlobally: !($event.enabledGlobally || $event.enabledForPlans) } }), 'Feature flag mis à jour.', 'Mise à jour du feature flag en cours…')"
            @remove="confirmAct(`Supprimer le feature flag ${$event.key} ? La fonctionnalité reviendra à son comportement par défaut.`, () => $fetch(`/api/admin/feature-flags/${$event.key}`, { method: 'DELETE' }), 'Feature flag supprimé.', 'Suppression du feature flag en cours…')" />
        </section>
        <section v-else-if="tab === 'projects'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Projets & contenu</h2>
          <p :class="$style.muted">{{ projects.length }} projets cloud · modération des projets partagés publiquement. Vues, copies et signalements ne sont pas encore mesurés.</p>
          <ul :class="$style.list"><li v-for="p in projects" :key="p.id"><strong>{{ p.name }}</strong><span>{{ p.ownerEmail }} · {{ p.visibility }}{{ p.classId ? ' · classe' : '' }} · modifié le {{ p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('fr-FR') : '—' }}</span></li></ul>
          <p v-if="!projects.length">Aucun projet cloud pour le moment.</p>
        </section>
        <section v-else-if="tab === 'support'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Support & modération</h2>
          <ModerationPanel :users="support?.users ?? []" :history="support?.history ?? []"
            :actor-id="session.user.id" :actor-role="session.adminRole" :read-only="isReadonly()"
            @suspend="act(() => $fetch(`/api/admin/users/${$event.userId}/suspend`, { method: 'POST', body: { reason: $event.reason, durationDays: $event.durationDays } }), 'Compte suspendu, motif et durée journalisés.', 'Suspension du compte en cours…')"
            @reactivate="act(() => $fetch(`/api/admin/users/${$event.userId}/reactivate`, { method: 'POST', body: { reason: $event.reason } }), 'Compte réactivé, motif journalisé.', 'Réactivation du compte en cours…')" />
        </section>
        <section v-else-if="tab === 'admins'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Super admins & rôles</h2>
          <ul :class="$style.list"><li v-for="a in admins" :key="a.id"><strong>{{ a.displayName }}</strong><span>{{ a.email }} · {{ a.role }}{{ a.cognitoGroup ? ` · groupe Cognito « ${a.cognitoGroup} »` : '' }}{{ a.isOwner ? ' · non révocable' : '' }}</span>
            <button v-if="!a.isOwner && session.adminRole === 'proprietaire'" type="button" @click="act(() => $fetch(`/api/admin/admins/${a.userId}`, { method: 'DELETE' }), 'Administrateur révoqué et retiré du groupe Cognito du même nom.', 'Retrait du rôle en cours…')">Révoquer</button></li></ul>
          <form v-if="session.adminRole === 'proprietaire'" :class="$style.inline" @submit.prevent="act(() => $fetch('/api/admin/admins', { method: 'POST', body: designate }), 'Administrateur désigné et ajouté au groupe Cognito du même nom.', 'Ajout du rôle en cours…')">
            <select v-model.number="designate.userId" required><option :value="0" disabled>Choisir un utilisateur</option><option v-for="u in users" :key="u.id" :value="u.id">{{ u.email }}</option></select>
            <select v-model="designate.role"><option value="super_admin">Super admin</option><option value="super_admin_readonly">Super admin Readonly</option><option value="support">Support</option><option value="finance">Finance</option></select>
            <button :class="$style.primary">Désigner</button>
          </form>
          <p v-else :class="$style.muted">Seul le propriétaire désigne et révoque les administrateurs.</p>
          <h3>Matrice de permissions par rôle</h3>
          <p :class="$style.muted">Règle : seul le propriétaire peut désigner ou révoquer un super admin ; son accès est non révocable. Super admin : accès complet sauf désignation. Support : clients, suspension, support et modération. Finance : KPI, abonnements, plans, codes promo et audit. Super admin Readonly : tout le dashboard en lecture seule, aucune écriture (refus serveur), éditeurs de pages légales consultables sans enregistrer ni publier. Pages légales en écriture : propriétaire uniquement. Synchronisation Cognito : attribuer un rôle ajoute la personne au groupe Cognito du même nom (super-admin, super-admin-readonly, support, finance — groupe créé s’il est absent), révoquer l’en retire ; effet à sa prochaine connexion. En cas d’échec Cognito, le rôle n’est pas modifié et l’erreur est affichée et journalisée.</p>
        </section>
        <section v-else-if="tab === 'audit'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Journal d’audit</h2>
          <input v-model="auditFilter" :class="$style.search" placeholder="Filtrer par type d’action…" aria-label="Filtrer le journal d’audit" /><ul :class="$style.list"><li v-for="e in filteredAudit()" :key="e.id"><strong>{{ e.action }}</strong><span>{{ e.actorEmail }} ({{ e.actorRole }}) · {{ e.targetType }} {{ e.targetId }} · {{ e.createdAt }}</span></li></ul>
        </section>
        <template v-for="[key, label, slug, publicPath] in legalTabs" :key="key">
          <LegalPageEditorPanel v-if="tab === key && (isOwner() || isReadonly())" :slug="slug" :label="label.replace(' (éditeur)', '')" :public-path="publicPath" :read-only="isReadonly()" />
        </template>
        <section v-if="tab === 'settings'" :class="$style.flatSection"><h2 :class="$style.tabTitle">Paramètres plateforme</h2>
          <p :class="$style.muted">Réglages du propriétaire, persistés en base et journalisés dans l’audit. Priorité : <strong>base de données &gt; variables d’environnement</strong> — l’environnement ne sert que de secours initial tant que rien n’est enregistré ici.{{ isOwner() ? '' : ' Votre rôle peut consulter ces réglages, seul le propriétaire les modifie (refus serveur).' }}</p>
          <form :class="$style.planForm" @submit.prevent="act(() => $fetch('/api/admin/settings', { method: 'PUT', body: { trialDays: trialForm.trialDays } }), 'Jours d’essai enregistrés : home, abonnements, dashboard et Checkout Stripe suivent.', 'Enregistrement des jours d’essai en cours…')">
            <strong>Essai gratuit des plans payants</strong>
            <label>Jours d’essai (0 = aucun essai)<input v-model.number="trialForm.trialDays" type="number" min="0" max="90" step="1" :disabled="!isOwner()" /></label>
            <span v-if="pricing">Valeur effective : {{ pricing.trialDays }} jour(s) — source : {{ pricing.trialSource === 'base' ? 'base de données (ce réglage)' : 'variable d’environnement NUXT_STRIPE_TRIAL_DAYS (secours, rien d’enregistré)' }}. Prix : source {{ pricing.pricesSource === 'base' ? 'base de données' : 'valeurs proposées' }}.</span>
            <button :class="$style.primary" :disabled="!isOwner()">Enregistrer les jours d’essai</button>
          </form>
          <p :class="$style.muted">Les prix Stripe se sélectionnent dans « Plans &amp; prix » (listes déroulantes depuis l’API Stripe, lien vers le dashboard Stripe pour créer/modifier les prix). Inscriptions, relances de paiement, mode maintenance, émetteur et code TVA Abby restent pilotés par les variables d’environnement du pipeline : ils ne sont pas éditables ici, pour ne pas afficher de réglage sans effet réel.</p>
          <button v-if="tabKeys.includes('flags')" type="button" :class="$style.primary" @click="openTab('flags')">Ouvrir les feature flags</button>
        </section>
      </div>
      <nav :class="$style.bottomBar" aria-label="Sections principales">
        <button v-for="[key, label] in shortcuts" :key="key" type="button"
          :aria-current="tab === key ? 'page' : undefined" @click="openTab(key)">{{ label }}</button>
      </nav>
    </div>
    <AdminActionLoader :label="pendingLabel" />
  </SaasShell>
</template>
<style module>
.layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  margin: 24px -32px -32px;
  align-items: start;
}
.side {
  display: grid;
  gap: 6px;
  background: var(--abs-sidebar-admin);
  min-height: 72vh;
  padding: 24px 16px;
  align-content: start;
  align-self: stretch;
}
.side button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  padding: 10px 11px;
  border-radius: 8px;
  color: var(--abs-text);
  font-weight: 600;
  font-size: 14.5px;
  min-height: 44px;
}
.side button:hover { background: var(--abs-amber-bg); }
.side button[data-active="true"] { background: var(--abs-amber-strong); color: var(--abs-on-accent); }
.sideGroup { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: var(--abs-muted); margin: 16px 10px 8px; }
.sideGroup:first-child { margin-top: 0; }
.badge { margin-inline-start: auto; background: var(--abs-amber-bg); color: var(--abs-amber-soft); font-size: 11.5px; font-weight: 800; border-radius: 999px; padding: 1px 8px; }
.side button[data-active="true"] .badge { background: var(--abs-surface); }
.content { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 4px 32px 32px; overflow-wrap: anywhere; }
.grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.grid > section { margin: 0; min-width: 0; }
.grid button { margin-top: 8px; color: var(--abs-amber-soft); text-decoration: underline; }
.big { font-size: 28px; font-weight: 800; color: var(--abs-text); }
.list { display: grid; gap: 10px; list-style: none; margin-top: 14px; }
.list li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 13px 4px; }
.list span { color: var(--abs-muted); } .list button { margin-inline-start: auto; color: var(--abs-amber-soft); text-decoration: underline; }
.inline { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 8px; }
.inline input, .inline select { min-width: 0; max-width: 100%; background: var(--abs-surface); border: 1px solid #334155; border-radius: 10px; padding: 11px 14px; color: var(--abs-text); min-height: 46px; }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; }
.search { width: 100%; background: var(--abs-surface); border: 1px solid #334155; border-radius: 8px; padding: 11px 14px; color: var(--abs-text); min-height: 46px; margin-bottom: 12px; } .planForm { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; align-items: end; border: 1px solid var(--abs-line); border-radius: 12px; padding: 16px; margin-top: 14px; background: var(--abs-surface); } .planForm label { display: grid; gap: 6px; color: var(--abs-muted); font-weight: 600; min-width: 0; } .planForm > span { min-width: 0; overflow-wrap: anywhere; } .planForm input, .planForm select { background: var(--abs-surface); border: 1px solid #334155; border-radius: 8px; padding: 10px 12px; color: var(--abs-text); min-height: 44px; width: 100%; min-width: 0; max-width: 100%; text-overflow: ellipsis; }
.muted { color: var(--abs-muted); margin-top: 14px; }
.error { color: var(--saas-error); margin-top: 16px; } .info { color: var(--abs-accent-soft); margin-top: 16px; }
.flatSection { display: grid; gap: 18px; grid-template-columns: minmax(0, 1fr); align-content: start; }
.tabTitle { font-size: 24px; font-weight: 800; letter-spacing: -.01em; }
.charts { display: grid; grid-template-columns: minmax(0, 2fr) minmax(250px, 1fr); gap: 20px; }
.chartCard { background: var(--abs-surface); border: 1px solid var(--abs-line); border-radius: 16px; padding: 24px; }
.chartCard h2 { font-size: 17px; }
.bars { display: flex; gap: 16px; margin-top: 24px; }
.barCol { display: grid; grid-template-rows: auto 148px auto; justify-items: center; gap: 8px; flex: 1; text-align: center; }
.track { width: min(52px, 100%); display: flex; align-items: end; border-bottom: 1px solid var(--abs-line); }
.track i { width: 100%; border-radius: 8px 8px 0 0; }
.donut { position: relative; width: 150px; height: 150px; margin: 16px auto; border-radius: 50%; display: grid; place-content: center; text-align: center; }
.donut::before { content: ''; position: absolute; inset: 14px; background: var(--abs-surface); border-radius: 50%; }
.donut strong { position: relative; font-size: 30px; }
.donut span { position: relative; font-size: 13px; }
.exportBtn { width: 100%; border: 1px solid var(--abs-line); color: var(--abs-text); border-radius: 10px; padding: 11px; font-weight: 700; }
.exportBtn:hover { background: var(--abs-amber-bg); }
.bottomBar, .burgerButton, .scrim { display: none; }
@media (max-width: 1160px) {
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 960px) {
  .charts { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 800px) {
  .layout { margin: 16px 0 0; gap: 16px; grid-template-columns: 208px minmax(0, 1fr); }
  .content { padding: 0; }
  .side { padding: 16px 8px; }
}
@media (max-width: 760px) {
  .layout { grid-template-columns: minmax(0, 1fr); }
  .grid { gap: 12px; }
  .grid > section { padding: 14px; }
  .big { font-size: 22px; }
  .chartCard { padding: 16px; }
  .side { display: none; }
  .burgerButton {
    display: grid;
    place-items: center;
    position: fixed;
    top: 12px;
    right: 14px;
    z-index: 62;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    border: 1px solid var(--abs-amber);
    background: var(--abs-surface);
    color: var(--abs-text);
  }
  .scrim { display: block; position: fixed; inset: 0; z-index: 60; background: rgba(15, 23, 42, .34); }
  .side.navSheet {
    display: grid;
    position: fixed;
    inset: 64px 14px auto auto;
    width: min(356px, 100vw - 28px);
    z-index: 61;
    min-height: 0;
    max-height: calc(100dvh - 78px - env(safe-area-inset-bottom));
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--abs-surface);
    border: 1px solid var(--abs-line);
    border-radius: 16px;
    padding: 14px;
    box-shadow: var(--abs-shadow);
  }
  .bottomBar {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    position: fixed;
    inset: auto 0 0;
    z-index: 59;
    background: var(--abs-surface);
    border-top: 2px solid var(--abs-amber);
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
  }
  .bottomBar button {
    color: var(--abs-text);
    font-size: 12px;
    font-weight: 600;
    min-height: 44px;
    padding: 4px 2px;
    border-radius: 8px;
  }
  .bottomBar button[aria-current="page"] { color: var(--abs-amber-soft); background: var(--abs-amber-bg); }
}
@media (max-width: 360px) {
  .grid { grid-template-columns: minmax(0, 1fr); }
  .bottomBar button { font-size: 11px; }
}
</style>
