<script setup lang="ts">
import { onMounted, ref } from 'vue'
useSeoMeta({ title: 'Administration — ArduinoBlock Studio', robots: 'noindex' })
const tab = ref('kpi'); const session = ref<any>(null); const error = ref(''); const info = ref('')
const kpi = ref<any>(null); const users = ref<any[]>([]); const subs = ref<any>(null)
const plans = ref<any[]>([]); const promos = ref<any[]>([]); const flags = ref<any[]>([])
const admins = ref<any[]>([]); const auditEntries = ref<any[]>([]); const support = ref<any>(null)
const promoForm = ref({ code: '', percentOff: 20 }); const flagForm = ref({ key: '', description: '', enabledGlobally: false })
const designate = ref({ userId: 0, role: 'support' })
const tabs = [['kpi', 'KPI plateforme'], ['users', 'Utilisateurs'], ['subscriptions', 'Abonnements / paiements'], ['plans', 'Plans & prix'], ['promos', 'Codes promo'], ['flags', 'Feature flags'], ['support', 'Support / modération'], ['admins', 'Super admins & rôles'], ['audit', 'Journal d’audit']] as const
async function tryFetch(url: string) { try { return await $fetch<any>(url) } catch { return null } }
async function load() {
  try {
    session.value = await $fetch('/api/auth/session')
    if (!session.value.adminRole) { error.value = 'Accès administration refusé : ce compte n’a pas de rôle d’administration.'; return }
    if (!session.value.totpEnabled) { error.value = 'MFA TOTP obligatoire : activez la double authentification dans Mon espace → Sécurité avant d’accéder à l’administration.'; return }
    kpi.value = await tryFetch('/api/admin/overview')
    users.value = (await tryFetch('/api/admin/users'))?.users ?? []
    subs.value = await tryFetch('/api/admin/subscriptions')
    plans.value = (await tryFetch('/api/admin/plans'))?.plans ?? []
    promos.value = (await tryFetch('/api/admin/promo-codes'))?.promoCodes ?? []
    flags.value = (await tryFetch('/api/admin/feature-flags'))?.flags ?? []
    admins.value = (await tryFetch('/api/admin/admins'))?.admins ?? []
    auditEntries.value = (await tryFetch('/api/admin/audit'))?.entries ?? []
    support.value = await tryFetch('/api/admin/support')
  } catch (e: any) {
    if (e?.statusCode === 401 || e?.response?.status === 401) await navigateTo('/connexion')
    else error.value = e?.data?.statusMessage ?? 'Administration momentanément indisponible.'
  }
}
onMounted(load)
async function act(fn: () => Promise<any>, message: string) {
  try { await fn(); info.value = message; await load() } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Action refusée.' }
}
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
</script>
<template>
  <SaasShell admin title="Administration" :subtitle="session ? `${session.user.displayName} · ${session.adminRole}` : 'Chargement…'" :user-label="session?.user.email">
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info">{{ info }}</p>
    <div v-if="session?.adminRole && session?.totpEnabled" :class="$style.layout">
      <nav :class="$style.side" aria-label="Sections administration">
        <button v-for="[key, label] in tabs" :key="key" type="button" :data-active="tab === key" @click="tab = key">{{ label }}</button>
      </nav>
      <div :class="$style.content">
        <div v-if="tab === 'kpi'" :class="$style.grid">
          <SaasCard title="Inscrits"><p :class="$style.big">{{ kpi?.users ?? '—' }}</p></SaasCard>
          <SaasCard title="Abonnements actifs"><p :class="$style.big">{{ kpi?.subscriptions ?? '—' }}</p></SaasCard>
          <SaasCard title="Revenu récurrent mensuel"><p :class="$style.big">{{ kpi ? euros(kpi.mrrCents) : '—' }}</p></SaasCard>
          <SaasCard title="Essais / impayés"><p :class="$style.big">{{ kpi?.trials ?? 0 }} / {{ kpi?.unpaid ?? 0 }}</p></SaasCard>
          <SaasCard title="Revenus encaissés"><p :class="$style.big">{{ kpi ? euros(kpi.revenueCents ?? 0) : '—' }}</p></SaasCard>
          <SaasCard title="Factures Abby en attente"><p :class="$style.big">{{ kpi?.pendingAbby ?? 0 }}</p><button type="button" @click="act(() => $fetch('/api/admin/billing/retry-abby', { method: 'POST' }), 'Reprise Abby lancée.')">Relancer l’émission Abby</button></SaasCard>
          <SaasCard title="Projets cloud"><p :class="$style.big">{{ kpi?.projects ?? '—' }}</p></SaasCard>
          <SaasCard title="Par plan"><p v-for="(n, code) in kpi?.byPlan" :key="code">{{ code }} : {{ n }}</p></SaasCard>
        </div>
        <SaasCard v-else-if="tab === 'users'" title="Utilisateurs / clients">
          <ul :class="$style.list"><li v-for="u in users" :key="u.id"><strong>{{ u.displayName }}</strong><span>{{ u.email }} · {{ u.planCode }} · {{ u.status }}{{ u.adminRole ? ` · ${u.adminRole}` : '' }}</span>
            <button v-if="u.status !== 'suspendu'" type="button" @click="act(() => $fetch(`/api/admin/users/${u.id}/suspend`, { method: 'POST' }), 'Compte suspendu.')">Suspendre</button>
            <button v-else type="button" @click="act(() => $fetch(`/api/admin/users/${u.id}/reactivate`, { method: 'POST' }), 'Compte réactivé.')">Réactiver</button></li></ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'subscriptions'" title="Abonnements / paiements">
          <ul :class="$style.list"><li v-for="s in subs?.subscriptions" :key="s.id"><strong>{{ s.email }}</strong><span>{{ s.planCode }} · {{ s.status }} · {{ s.billingPeriod }}</span></li></ul>
          <h3>Factures et avoirs</h3>
          <ul :class="$style.list"><li v-for="i in subs?.invoices" :key="i.id"><strong>{{ i.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ i.id }}</strong><span>{{ euros(i.amountCents) }} · {{ i.status }}<template v-if="i.abbyLastError"> · {{ i.abbyLastError }}</template></span></li></ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'plans'" title="Plans & prix">
          <ul :class="$style.list"><li v-for="p in plans" :key="p.id"><strong>{{ p.name }}</strong><span>{{ euros(p.priceMonthlyCents) }}/mois · {{ euros(p.priceYearlyCents) }}/an</span></li></ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'promos'" title="Codes promo">
          <form :class="$style.inline" @submit.prevent="act(() => $fetch('/api/admin/promo-codes', { method: 'POST', body: promoForm }), 'Code promo créé.')">
            <input v-model="promoForm.code" placeholder="CODE" required /><input v-model.number="promoForm.percentOff" type="number" min="1" max="100" /><button :class="$style.primary">Créer</button>
          </form>
          <ul :class="$style.list"><li v-for="p in promos" :key="p.id"><strong>{{ p.code }}</strong><span>{{ p.percentOff }} % · {{ p.timesRedeemed }} usages · {{ p.isActive ? 'actif' : 'inactif' }}</span>
            <button type="button" @click="act(() => $fetch(`/api/admin/promo-codes/${p.id}`, { method: 'PATCH', body: { isActive: !p.isActive } }), 'Code mis à jour.')">{{ p.isActive ? 'Désactiver' : 'Activer' }}</button></li></ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'flags'" title="Feature flags">
          <form :class="$style.inline" @submit.prevent="act(() => $fetch('/api/admin/feature-flags', { method: 'PUT', body: flagForm }), 'Flag enregistré.')">
            <input v-model="flagForm.key" placeholder="cle_du_flag" required /><input v-model="flagForm.description" placeholder="Description" />
            <label><input v-model="flagForm.enabledGlobally" type="checkbox" /> Global</label><button :class="$style.primary">Enregistrer</button>
          </form>
          <ul :class="$style.list"><li v-for="f in flags" :key="f.id"><strong>{{ f.key }}</strong><span>{{ f.description }} · {{ f.enabledGlobally ? 'global' : f.enabledForPlans || 'désactivé' }}</span></li></ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'support'" title="Support / modération">
          <p>{{ support?.totalUsers ?? 0 }} comptes, {{ support?.suspended?.length ?? 0 }} suspendus.</p>
          <ul :class="$style.list"><li v-for="u in support?.suspended" :key="u.id"><strong>{{ u.email }}</strong><span>suspendu</span></li></ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'admins'" title="Super admins & rôles">
          <ul :class="$style.list"><li v-for="a in admins" :key="a.id"><strong>{{ a.displayName }}</strong><span>{{ a.email }} · {{ a.role }}{{ a.isOwner ? ' · non révocable' : '' }}</span>
            <button v-if="!a.isOwner && session.adminRole === 'proprietaire'" type="button" @click="act(() => $fetch(`/api/admin/admins/${a.userId}`, { method: 'DELETE' }), 'Administrateur révoqué.')">Révoquer</button></li></ul>
          <form v-if="session.adminRole === 'proprietaire'" :class="$style.inline" @submit.prevent="act(() => $fetch('/api/admin/admins', { method: 'POST', body: designate }), 'Administrateur désigné. Pensez au groupe Cognito correspondant.')">
            <select v-model.number="designate.userId" required><option :value="0" disabled>Choisir un utilisateur</option><option v-for="u in users" :key="u.id" :value="u.id">{{ u.email }}</option></select>
            <select v-model="designate.role"><option value="super_admin">Super admin</option><option value="support">Support</option><option value="finance">Finance</option></select>
            <button :class="$style.primary">Désigner</button>
          </form>
          <p v-else :class="$style.muted">Seul le propriétaire désigne et révoque les administrateurs.</p>
        </SaasCard>
        <SaasCard v-else-if="tab === 'audit'" title="Journal d’audit">
          <ul :class="$style.list"><li v-for="e in auditEntries" :key="e.id"><strong>{{ e.action }}</strong><span>{{ e.actorEmail }} ({{ e.actorRole }}) · {{ e.targetType }} {{ e.targetId }} · {{ e.createdAt }}</span></li></ul>
        </SaasCard>
      </div>
    </div>
  </SaasShell>
</template>
<style module>
.layout { display: grid; grid-template-columns: 240px 1fr; gap: 24px; margin-top: 28px; align-items: start; }
.side { display: grid; gap: 6px; background: #07272e; border: 1px solid #123c3a; border-radius: 16px; padding: 12px; }
.side button { text-align: left; padding: 11px 14px; border-radius: 10px; color: #c9e8e2; font-weight: 600; min-height: 44px; }
.side button[data-active="true"] { background: #3f2a08; color: #fbbf24; }
.content { display: grid; gap: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 20px; }
.big { font-size: 1.8rem; font-weight: 800; color: #fbbf24; }
.list { display: grid; gap: 10px; list-style: none; margin-top: 14px; }
.list li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border: 1px solid #123c3a; border-radius: 12px; padding: 13px 16px; }
.list span { color: #9fc6bf; } .list button { margin-inline-start: auto; color: #fbbf24; text-decoration: underline; }
.inline { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-bottom: 8px; }
.inline input, .inline select { background: #04121a; border: 1px solid #1d5a55; border-radius: 10px; padding: 11px 14px; color: #e6f4f1; min-height: 46px; }
.primary { background: #f59e0b; color: #2a1802; font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; }
.muted { color: #9fc6bf; margin-top: 14px; }
.error { color: #fca5a5; margin-top: 16px; } .info { color: #5eead4; margin-top: 16px; }
@media (max-width: 800px) { .layout { grid-template-columns: 1fr; } .side { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); } }
</style>
