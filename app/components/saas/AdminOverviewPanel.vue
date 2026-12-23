<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { computed } from 'vue'
import { canAdmin, canAdminWrite, type AdminRole } from '#shared/saas/permissions'
import { planByCode } from '#shared/saas/plans'
import type { AdminAccount, AdminBilling } from './AdminPaymentsPanel.vue'
import AdminReceiptsChart from './AdminReceiptsChart.vue'
import ui from '~/assets/css/dashboard.module.css'

interface Overview {
  users: number
  projects: number
  subscriptions: number
  trials: number
  unpaid: number
  mrrCents: number
  revenueCents: number
  pendingAbby: number
  byPlan: Record<string, number>
}

const props = defineProps<{
  kpi: Overview | null
  users: AdminAccount[]
  subs: AdminBilling | null
  role: AdminRole
  readOnly: boolean
}>()
defineEmits<{ retry: [], navigate: [key: 'subscriptions'] }>()

const today = new Date()
const timeZone = 'Europe/Paris'
const date = today.toLocaleDateString('fr-FR', { timeZone, dateStyle: 'full' })
const dateTime = new Intl.DateTimeFormat('fr-FR', { timeZone, dateStyle: 'long', timeStyle: 'short' })
const euros = (cents: number) => (cents / 100).toLocaleString('fr-FR', {
  style: 'currency', currency: 'EUR', minimumFractionDigits: cents % 100 ? 2 : 0,
})
const metrics = computed(() => {
  const kpi = props.kpi
  if (!kpi) return []
  return [
    { name: 'MRR', value: euros(kpi.mrrCents), note: 'Mensuel estimé' },
    { name: 'Abonnements actifs', value: kpi.subscriptions.toLocaleString('fr-FR'), note: 'Gratuit et essais inclus' },
    { name: 'Inscrits', value: kpi.users.toLocaleString('fr-FR'), note: kpi.projects.toLocaleString('fr-FR') + (kpi.projects === 1 ? ' projet cloud' : ' projets cloud') },
    { name: 'Revenus encaissés', value: euros(kpi.revenueCents), note: 'Cumul net des avoirs' },
    { name: 'MRR moyen', value: kpi.subscriptions ? euros(Math.round(kpi.mrrCents / kpi.subscriptions)) : '—', note: 'Par abonnement actif' },
  ]
})

const colors: Record<string, string> = { decouverte: '#94a3b8', maker: '#14b8a6', classe_pro: '#d97706' }
const plans = computed(() => {
  const kpi = props.kpi
  if (!kpi) return []
  return Object.entries(kpi.byPlan).map(([code, count]) => ({
    name: code === 'decouverte' ? 'Découverte (gratuit)' : planByCode(code).name,
    count, color: colors[code] ?? '#64748b',
    percent: kpi.subscriptions ? count / kpi.subscriptions * 100 : 0,
  }))
})
const ring = computed(() => {
  if (!props.kpi?.subscriptions) return 'var(--dash-divider)'
  let offset = 0
  const stops = plans.value.map(plan => {
    const start = offset
    offset += plan.percent
    return `${plan.color} ${start}% ${offset}%`
  })
  return `conic-gradient(${stops.join(', ')})`
})
// Les essais figurent déjà dans la répartition des abonnements actifs.
const legend = computed(() => {
  const kpi = props.kpi
  if (!kpi) return []
  return [...plans.value, {
    name: 'Essais en cours', count: kpi.trials, color: '#38bdf8',
    percent: kpi.subscriptions ? kpi.trials / kpi.subscriptions * 100 : 0,
  }]
})

const statuses: Record<string, string> = {
  actif: 'Abonnement actif', essai: 'Essai', annule: 'Annulation',
  impaye: 'Impayé', pause: 'Mise en pause', en_attente: 'En attente',
}
const activity = computed(() => {
  if (!props.subs) return []
  const names = new Map(props.users.map(user => [String(user.id), user.displayName]))
  return props.subs.subscriptions
    .filter(sub => sub.billingPeriod !== 'interne')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 3)
    .map(sub => ({
      id: sub.id,
      title: (statuses[sub.status] ?? sub.status) + ' ' + planByCode(sub.planCode).name,
      account: names.get(String(sub.userId)) || sub.email || 'Compte #' + sub.userId,
      updated: dateTime.format(new Date(sub.updatedAt)),
      period: sub.billingPeriod,
    }))
})
const ending = computed(() => props.subs?.subscriptions.filter(sub => {
  if (sub.status !== 'essai' || !sub.trialEndsAt) return false
  const remaining = Date.parse(sub.trialEndsAt) - today.getTime()
  return remaining > 0 && remaining <= 48 * 60 * 60 * 1000
}).length)
</script>

<template>
  <section :class="[ui.stack, $style.overview]">
    <div>
      <AdminViewTitle>Vue d’ensemble plateforme</AdminViewTitle>
      <p :class="[ui.subtitle, $style.date]">{{ date }} · revenus et abonnements hors accès internes</p>
    </div>
    <p v-if="!kpi" :class="ui.muted">Les indicateurs sont indisponibles.</p>
    <template v-else>
      <dl :class="[ui.panel, $style.metrics]">
        <div v-for="metric in metrics" :key="metric.name">
          <dt>{{ metric.name }}</dt>
          <dd :class="{ [$style.long]: metric.value.length > 8 }">{{ metric.value }}</dd>
          <dd>{{ metric.note }}</dd>
        </div>
      </dl>

      <div :class="$style.columns">
        <div :class="ui.stack">
          <AdminReceiptsChart :invoices="subs?.invoices" :today="today" />

          <section :class="[ui.panel, $style.activity]">
            <div>
              <h3 :class="ui.title">Derniers mouvements</h3>
              <p :class="ui.muted">Abonnements, essais et annulations par date de mise à jour</p>
            </div>
            <p v-if="!subs" :class="ui.muted">Historique des abonnements indisponible.</p>
            <p v-else-if="!activity.length" :class="ui.muted">Aucun mouvement pour le moment.</p>
            <ul v-else :class="$style.list">
              <li v-for="event in activity" :key="event.id">
                <strong>{{ event.title }} — {{ event.account }}</strong>
                <p :class="ui.muted">{{ event.updated }} · {{ event.period }}</p>
              </li>
            </ul>
          </section>
        </div>

        <div :class="[ui.stack, $style.aside]">
          <section :class="ui.panel">
            <div>
              <h3 :class="ui.title">Répartition par plan</h3>
              <p :class="ui.muted">
                {{ kpi.users.toLocaleString('fr-FR') }} compte{{ kpi.users === 1 ? '' : 's' }} au total
                <span :class="$style.mobile"> · {{ kpi.subscriptions }} abonnement{{ kpi.subscriptions === 1 ? '' : 's' }}</span>
              </p>
            </div>
            <div :class="$style.summary">
              <div :class="$style.ring" :style="{ background: ring }" aria-hidden="true" />
              <p><strong>{{ kpi.subscriptions }}</strong>abonnement{{ kpi.subscriptions === 1 ? '' : 's' }} actif{{ kpi.subscriptions === 1 ? '' : 's' }}</p>
            </div>
            <ul :class="$style.legend">
              <li v-for="plan in legend" :key="plan.name">
                <span :class="$style.dot" :style="{ background: plan.color }" aria-hidden="true" />
                <span>{{ plan.name }}</span>
                <strong>{{ plan.count.toLocaleString('fr-FR') }}</strong>
                <div :class="$style.meter" aria-hidden="true"><div :style="{ width: plan.percent + '%' }" /></div>
              </li>
            </ul>
          </section>

          <section :class="[ui.panel, { [$style.alert]: kpi.unpaid || kpi.pendingAbby }]">
            <div>
              <h3 :class="ui.title">Alertes</h3>
              <p :class="ui.muted">À traiter en priorité</p>
            </div>
            <ul :class="$style.list">
              <li>
                <strong>{{ kpi.unpaid }} paiement{{ kpi.unpaid === 1 ? '' : 's' }} échoué{{ kpi.unpaid === 1 ? '' : 's' }}</strong>
                <button v-if="canAdmin(role, 'subscriptions')" type="button" :class="ui.link" @click="$emit('navigate', 'subscriptions')">
                  Voir les paiements
                </button>
                <span v-if="kpi.unpaid" :class="[ui.badge, $style.urgent]">Urgent</span>
              </li>
              <li v-if="ending != null">
                <strong>{{ ending }} essai{{ ending === 1 ? ' se termine' : 's se terminent' }} sous 48 h</strong>
                <span v-if="ending" :class="[ui.badge, $style.follow]">À suivre</span>
              </li>
              <li>
                <strong>Factures Abby en attente</strong>
                <p :class="ui.muted">{{ kpi.pendingAbby }} document{{ kpi.pendingAbby === 1 ? '' : 's' }} à émettre</p>
                <button v-if="kpi.pendingAbby && !readOnly && canAdminWrite(role, 'subscriptions')" type="button" :class="ui.link" @click="$emit('retry')">
                  Relancer l’émission Abby
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </template>
  </section>
</template>

<style module>
.overview { container-type: inline-size; }
.date::first-letter { text-transform: uppercase; }
dl.metrics { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; padding-inline: 32px; }
.metrics > div { position: relative; display: grid; align-content: start; gap: 4px; padding-inline: 24px 12px; font-size: 12px; container-type: inline-size; }
.metrics > div + div::before { content: ''; position: absolute; left: 0; height: 72px; border-left: 1px solid var(--dash-divider); }
.metrics dt { color: var(--saas-muted); font-weight: 700; }
.metrics dd { font-size: min(30px, 20cqw); font-weight: 800; }
.metrics dd.long { font-size: clamp(16px, 15cqw, 30px); }
.metrics dd + dd { font-size: 12px; font-weight: 600; color: light-dark(#15803d,#86efac); }

.columns { display: grid; grid-template-columns: minmax(0,1fr) min(40%,400px); gap: 24px; }
.aside { padding-top: 64px; }
section.activity { padding-left: 72px; }
.list, .legend { list-style: none; }
.list li { display: grid; justify-items: start; gap: 2px; padding-block: 14px; }
.list strong { font-weight: 600; }
.list button { font-size: 13px; }
.list li + li, .legend li + li { border-top: 1px solid var(--dash-divider); margin-top: 16px; }
.list li + li { padding-top: 30px; }
.summary { display: flex; align-items: center; gap: 20px; font-size: 12px; color: var(--saas-muted); }
.summary strong { display: block; font-size: 28px; font-weight: 800; color: var(--saas-fg); }
.ring { width: 130px; flex-shrink: 0; aspect-ratio: 1; border-radius: 50%; padding: 26px; }
.ring::before { content: ''; display: block; height: 100%; background: var(--saas-card); border-radius: 50%; }
.legend li { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; padding-block: 10px; font-size: 13px; }
.legend li + li { padding-top: 26px; }
.dot { height: 12px; width: 12px; border-radius: 3px; }
.meter, .mobile, span.urgent, span.follow { display: none; }
@media (min-width: 801px) {
  section.alert { border-color: light-dark(#fecaca,#7f1d1d); }
}
@media (max-width: 1260px) {
  dl.metrics { padding-inline: 12px; }
  .metrics > div { padding-left: 12px; }
  .metrics dd { font-size: clamp(18px, 20cqw, 24px); }
  .ring { width: 100px; padding: 20px; }
  section.activity { padding-left: 28px; }
}
@media (max-width: 1100px) {
  .columns { grid-template-columns: minmax(0, 1fr); }
  .aside { padding-top: 0; }
}
@container (max-width: 840px) {
  dl.metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px 12px; align-items: start; padding: 0; border: 0; background: none; }
  .metrics > div { padding: 14px 16px; gap: 2px; border-radius: 16px; border: 1px solid var(--saas-line); background: var(--saas-card); }
  .metrics > div + div::before { display: none; }
  .metrics dt { font-weight: 600; }
}
@container (max-width: 530px) {
  dl.metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 800px) {
  .columns { gap: 14px; }
  section.activity { padding-left: 16px; }
  .summary, .dot { display: none; }
  .mobile { display: inline; }
  .list li, .legend li { padding-block: 0; gap: 6px; }
  .list li + li, .legend li + li { margin-top: 12px; padding-top: 12px; }
  .list p { font-size: 12.5px; line-height: 18px; }
  .legend li { grid-template-columns: 1fr auto; }
  .meter { display: block; grid-column: 1 / -1; height: 8px; overflow: hidden; background: light-dark(#f1f5f9,#1b2740); }
  .meter div { height: 100%; background: light-dark(#b45309,#d97706); border-radius: 6px; }
  span.urgent { display: inline-flex; background: light-dark(#fee2e2,#450a0a); color: light-dark(#991b1b,#fca5a5); }
  span.follow { display: inline-flex; background: light-dark(#fef3c7,#451a03); color: light-dark(#92400e,#fcd34d); }
}
</style>
