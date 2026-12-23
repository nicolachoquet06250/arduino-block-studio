<script setup lang="ts">
import { useBrandTitleSuffix } from '~/composables/useBrandTitleSuffix'
import { computed, nextTick, onMounted, provide, ref, shallowRef, watch } from 'vue'
import { authPathWithRedirect } from '#shared/saas/authRedirect'
import { canAdmin, isReadonlyAdmin, ROLE_LABELS, type AssignableAdminRole, type Capability } from '#shared/saas/permissions'
import { dbBoolean, sameId } from '#shared/saas/plans'
import { interfaceThemeFor } from '#shared/saas/themePreference'
import ui from '~/assets/css/dashboard.module.css'

useSeoMeta({ title: 'Administration — ArduinoBlock Studio', robots: 'noindex' })
const route = useRoute()
const session = ref<any>(null)
const brandSuffix = useBrandTitleSuffix(session)
const ready = ref(false)
const sampleData = ref(false)
provide('adminSampleData', sampleData)
const error = ref('')
const info = ref('')
const search = ref('')
const kpi = ref<any>(null)
const users = ref<any[]>([])
const subs = ref<any>(null)
const plans = ref<any[]>([])
const pricing = ref<any>(null)
const stripeCatalog = ref<any>(null)
const promos = ref<any[]>([])
const flags = ref<any[]>([])
const admins = ref<any[]>([])
const auditEntries = ref<any[]>([])
const support = ref<any>(null)
const projects = ref<any[]>([])
const role = computed(() => session.value?.adminRole)
const owner = computed(() => role.value === 'proprietaire')
const readOnly = computed(() => isReadonlyAdmin(role.value))
const allowed = (capability: Capability) => canAdmin(role.value, capability)
const legalTabs = [
  ['legal-mentions', 'Mentions légales (éditeur)', 'mentions-legales', '/mentions-legales'],
  ['legal-cgv', 'CGV / CGU (éditeur)', 'cgv', '/cgv'],
  ['legal-confidentialite', 'Confidentialité (éditeur)', 'confidentialite', '/confidentialite'],
] as const

const groups = computed(() => {
  if (!role.value || !session.value?.totpEnabled) return []
  return [
    { label: 'Plateforme', items: [
      { key: 'kpi', label: 'Vue d’ensemble plateforme', short: 'Vue d’ensemble', icon: '⌂', visible: allowed('kpi') },
      { key: 'users', label: 'Utilisateurs & clients', short: 'Utilisateurs', icon: '👥', visible: allowed('users') },
      { key: 'subscriptions', label: 'Abonnements & paiements', short: 'Paiements', icon: '💳', visible: allowed('subscriptions'), count: kpi.value?.unpaid },
    ] },
    { label: 'Offre & revenus', items: [
      { key: 'plans', label: 'Plans & prix', visible: allowed('plans') },
      { key: 'promos', label: 'Codes promo', visible: allowed('promo') },
      { key: 'flags', label: 'Feature flags', visible: allowed('flags') },
    ] },
    { label: 'Contenu & gouvernance', items: [
      { key: 'projects', label: 'Projets & contenu', visible: allowed('support') },
      { key: 'support', label: 'Support & modération', short: 'Support', icon: '🎧', visible: allowed('support'), count: support.value?.suspended?.length },
      { key: 'admins', label: 'Super admins & rôles', visible: true },
      { key: 'audit', label: 'Journal d’audit', visible: allowed('audit') },
      { key: 'settings', label: 'Paramètres plateforme', visible: allowed('plans') },
    ] },
    { label: 'Pages légales', items: legalTabs.map(([key, label]) => ({ key, label, visible: allowed('legal_consult') })) },
  ].map(group => ({ ...group, items: group.items.filter(item => item.visible) })).filter(group => group.items.length)
})
const tab = computed(() => {
  const available = groups.value.flatMap(g => g.items)
  return available.find(item => item.key === route.query.tab)?.key ?? available[0]?.key
})
const pendingLabel = ref('')
type Action = () => Promise<any>
const confirmation = shallowRef<{ message: string, fn: Action, done: string, label: string, trigger: HTMLElement | null }>()
function clearFeedback() {
  error.value = ''
  info.value = ''
  confirmation.value = undefined
}
watch(() => route.query.tab, () => {
  clearFeedback()
  search.value = ''
})
async function navigate(key: string, query = '') {
  if (pendingLabel.value) return
  clearFeedback()
  await navigateTo({ path: '/admin', query: key === 'kpi' ? {} : { tab: key } })
  search.value = query
  window.scrollTo(0, 0)
}

// Chaque route vérifie également le rôle et la MFA côté serveur.
async function load() {
  try {
    session.value = await $fetch('/api/auth/session')
    if (!role.value) { error.value = 'Accès administration refusé : ce compte n’a pas de rôle d’administration.'; return }
    if (!session.value.totpEnabled) { error.value = 'MFA TOTP obligatoire : activez la double authentification dans Mon espace → Sécurité avant d’accéder à l’administration.'; return }
    const unavailable: string[] = []
    const get = async (path: string, capability?: Capability) => {
      if (capability && !allowed(capability)) return null
      try { return await $fetch<any>('/api/admin/' + path) }
      catch { unavailable.push(path); return null }
    }
    const [overview, accounts, billing, catalog, codes, features, team, audit, moderation, content, status] = await Promise.all([
      get('overview', 'kpi'), get('users', 'users'), get('subscriptions', 'subscriptions'), get('plans', 'plans'),
      get('promo-codes', 'promo'), get('feature-flags', 'flags'), get('admins'), get('audit', 'audit'),
      get('support', 'support'), get('projects', 'support'),
      session.value.devMode && !ready.value ? $fetch('/api/auth/status').catch(() => null) : null,
    ])
    if (status && 'storeMode' in status) sampleData.value = status.storeMode === 'dev-memory'
    kpi.value = overview
    users.value = accounts?.users ?? []
    subs.value = billing
    plans.value = catalog?.plans ?? []
    pricing.value = catalog?.pricing ?? (await get('settings', 'plans'))?.pricing ?? null
    stripeCatalog.value = catalog?.stripe ?? null
    promos.value = codes?.promoCodes ?? []
    flags.value = features?.flags ?? []
    admins.value = team?.admins ?? []
    auditEntries.value = audit?.entries ?? []
    support.value = moderation
    projects.value = content?.projects ?? []
    if (unavailable.length) error.value = 'Certaines données sont momentanément indisponibles (' + unavailable.join(', ') + ').'
    ready.value = true
  } catch (e: any) {
    if (e?.statusCode === 401 || e?.response?.status === 401) await navigateTo(authPathWithRedirect('/connexion', route.fullPath))
    else error.value = e?.data?.statusMessage ?? 'Administration momentanément indisponible.'
  }
}
onMounted(load)

// SPEC-88 : le verrou couvre également le rechargement après chaque écriture.
async function act(fn: Action, message: string, label: string) {
  if (pendingLabel.value || readOnly.value || confirmation.value) return
  clearFeedback()
  pendingLabel.value = label
  try {
    const result = await fn()
    info.value = result?.note ?? message
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Action refusée.' }
  finally { pendingLabel.value = '' }
}
function confirmAct(message: string, fn: Action, done: string, label: string) {
  if (pendingLabel.value || readOnly.value || confirmation.value) return
  clearFeedback()
  confirmation.value = { message, fn, done, label, trigger: document.activeElement as HTMLElement | null }
  window.scrollTo(0, 0)
}
function resolveConfirmation(confirmed: boolean) {
  const action = confirmation.value
  if (!action) return
  confirmation.value = undefined
  if (confirmed) return act(action.fn, action.done, action.label)
  info.value = 'Action annulée — rien n’a été modifié, rien n’a été journalisé.'
  nextTick(() => action.trigger?.focus())
}
function designate(body: { userId: number, role: AssignableAdminRole }) {
  const target = users.value.find(user => sameId(user.id, body.userId))
  if (!owner.value || !target) return
  confirmAct('Attribuer le rôle « ' + ROLE_LABELS[body.role] + ' » à ' + target.email + ' et synchroniser son groupe Cognito ?',
    () => $fetch('/api/admin/admins', { method: 'POST', body }),
    'Administrateur désigné et ajouté au groupe Cognito du même nom.', 'Ajout du rôle en cours…')
}
function revoke({ userId, email }: { userId: number, email: string }) {
  if (!owner.value) return
  confirmAct('Révoquer les droits d’administration de ' + email + ' et retirer ce compte du groupe Cognito associé ?',
    () => $fetch('/api/admin/admins/' + userId, { method: 'DELETE' }),
    'Administrateur révoqué et retiré du groupe Cognito du même nom.', 'Retrait du rôle en cours…')
}
function savePlan({ id, name, body }: { id: number, name: string, body: Record<string, unknown> }) {
  act(() => $fetch('/api/admin/plans/' + id, { method: 'PATCH', body }),
    'Plan enregistré : prix Stripe sélectionnés reflétés partout.', 'Enregistrement du plan ' + name + ' en cours…')
}
function saveSettings(trialDays: number) {
  act(() => $fetch('/api/admin/settings', { method: 'PUT', body: { trialDays } }),
    'Jours d’essai enregistrés : home, abonnements, dashboard et Checkout Stripe suivent.', 'Enregistrement des jours d’essai en cours…')
}
function retryAbby() {
  act(() => $fetch('/api/admin/billing/retry-abby', { method: 'POST' }), 'Reprise Abby lancée.', 'Relance de l’émission Abby en cours…')
}
</script>

<template>
  <SaasShell admin title="Administration de la plateforme" :title-suffix="brandSuffix"
    :initial-theme="session?.user ? interfaceThemeFor(session.user.themePreference) : undefined">
    <template #dashboard="{ logout }">
      <AdminFrame :user="session?.user && { ...session.user, titleSuffix: brandSuffix }" :role="role" :tab="tab ?? ''" :groups="groups"
        :aria-busy="!!pendingLabel" :inert="!!pendingLabel || undefined" @logout="logout" @navigate="navigate">
        <p v-if="error" role="alert" :class="ui.error">{{ error }}</p>
        <p v-if="info" role="status" :class="ui.info">{{ info }}</p>
        <p v-if="readOnly" role="note" :class="ui.info">Super admin Readonly : accès en lecture seule à tout le dashboard administrateur.</p>
        <p v-if="!ready && !error" role="status">Chargement de l’administration…</p>
        <template v-if="ready && role && session.totpEnabled">
          <AdminConfirmation v-if="confirmation" :message="confirmation.message" :actor="session.user.displayName"
            @confirm="resolveConfirmation(true)" @cancel="resolveConfirmation(false)" />
          <div v-show="!confirmation" data-admin-content :class="ui.stack">
            <AdminOverviewPanel v-if="tab === 'kpi'" :kpi="kpi" :subs="subs" :users="users" :read-only="readOnly"
              :role="role" @retry="retryAbby" @navigate="navigate" />
            <AdminUsersPanel v-else-if="tab === 'users'" :users="users" :session="session" :query="search"
              @moderate="navigate('support', $event)" />
            <AdminPaymentsPanel v-else-if="tab === 'subscriptions'" :subs="subs" :users="users" :read-only="readOnly"
              :role="role" :stripe-mode="stripeCatalog?.mode" @retry="retryAbby" />
            <AdminPlansPanel v-else-if="tab === 'plans'" :plans="plans" :pricing="pricing" :stripe-catalog="stripeCatalog"
              :owner="owner" :read-only="readOnly" @save="savePlan" />
            <PromoCodesPanel v-else-if="tab === 'promos'" :promos="promos" :users="users" :read-only="readOnly"
                @create="act(() => $fetch('/api/admin/promo-codes', { method: 'POST', body: $event }), 'Code promo créé et synchronisé dans Stripe.', 'Création du code promo en cours…')"
                @toggle="act(() => $fetch(`/api/admin/promo-codes/${$event.id}`, { method: 'PATCH', body: { isActive: $event.status !== 'actif' } }), 'Code promo mis à jour dans l’application et dans Stripe.', 'Mise à jour du code promo en cours…')"
                @cancel="confirmAct(`Annuler définitivement le code ${$event.code} ? Il sera aussi désactivé dans Stripe.`, () => $fetch(`/api/admin/promo-codes/${$event.id}/cancel`, { method: 'POST' }), 'Code promo annulé dans l’application et dans Stripe.', 'Annulation du code promo en cours…')" />
            <FeatureFlagsPanel v-else-if="tab === 'flags'" :flags="flags" :read-only="readOnly"
                @save="act(() => $fetch('/api/admin/feature-flags', { method: 'PUT', body: $event }), 'Feature flag enregistré.', 'Enregistrement du feature flag en cours…')"
                @toggle="act(() => $fetch(`/api/admin/feature-flags/${$event.key}`, { method: 'PATCH', body: { enabledGlobally: !(dbBoolean($event.enabledGlobally) || $event.enabledForPlans) } }), 'Feature flag mis à jour.', 'Mise à jour du feature flag en cours…')"
                @remove="confirmAct(`Supprimer le feature flag ${$event.key} ? La fonctionnalité reviendra à son comportement par défaut.`, () => $fetch(`/api/admin/feature-flags/${$event.key}`, { method: 'DELETE' }), 'Feature flag supprimé.', 'Suppression du feature flag en cours…')" />
            <AdminProjectsPanel v-else-if="tab === 'projects'" :projects="projects" :query="search" @clear="search = ''" />
            <ModerationPanel v-else-if="tab === 'support'" :users="support?.users ?? []" :history="support?.history ?? []"
              :initial-query="search" :actor-id="session.user.id" :actor-role="session.adminRole" :read-only="readOnly"
                @suspend="act(() => $fetch(`/api/admin/users/${$event.userId}/suspend`, { method: 'POST', body: { reason: $event.reason, durationDays: $event.durationDays } }), 'Compte suspendu, motif et durée journalisés.', 'Suspension du compte en cours…')"
                @reactivate="act(() => $fetch(`/api/admin/users/${$event.userId}/reactivate`, { method: 'POST', body: { reason: $event.reason } }), 'Compte réactivé, motif journalisé.', 'Réactivation du compte en cours…')" />
            <AdminRolesPanel v-else-if="tab === 'admins'" :admins="admins" :users="users" :owner="owner"
              :read-only="readOnly" @designate="designate" @revoke="revoke" />
            <AdminAuditPanel v-else-if="tab === 'audit'" :entries="auditEntries" :users="users" />
            <AdminSettingsPanel v-else-if="tab === 'settings'" :pricing="pricing" :owner="owner" :read-only="readOnly"
              :can-flags="allowed('flags')" :stripe-mode="stripeCatalog?.mode" @save="saveSettings" @navigate="navigate" />
            <template v-for="[key, label, slug, publicPath] in legalTabs" :key="key">
              <LegalPageEditorPanel v-if="tab === key && allowed('legal_consult')" :slug="slug"
                :label="label.replace(' (éditeur)', '')" :public-path="publicPath" :read-only="readOnly" />
            </template>
          </div>
        </template>
      </AdminFrame>
      <AdminActionLoader :label="pendingLabel" />
    </template>
  </SaasShell>
</template>
