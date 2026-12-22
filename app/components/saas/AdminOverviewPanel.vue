<script setup lang="ts">
import { computed } from 'vue'

interface Overview {
  users: number
  projects: number
  subscriptions: number
  mrrCents: number
  revenueCents: number
  byPlan: Record<string, number>
  trials: number
  unpaid: number
  pendingAbby: number
}
interface Invoice {
  id: number
  kind: string
  status: string
  amountCents: number
  paidAt?: string
  issuedAt?: string
  createdAt: string
}
const props = defineProps<{
  kpi: Overview
  plans: { code: string, name: string }[]
  invoices?: Invoice[]
  readOnly: boolean
}>()
defineEmits<{ retry: [], export: [] }>()
const euros = (cents: number) => Number.isFinite(cents)
  ? (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: cents % 100 ? 2 : 0 })
  : '—'
const metrics = computed(() => {
  const { mrrCents, subscriptions, users, revenueCents, trials, projects } = props.kpi
  return [
    ['MRR', euros(mrrCents), 'Revenu mensuel'],
    ['Abonnés actifs', subscriptions, `${trials ?? 0} en essai`],
    ['Inscrits sur la plateforme', users, `${projects ?? 0} projets cloud`],
    ['Revenus encaissés', euros(revenueCents), 'Cumul net'],
    ['ARPU', subscriptions ? euros(Math.round(mrrCents / subscriptions)) : '—', 'Par abonné actif'],
  ]
})

// Le serveur fournit un MRR instantané. Le graphique historique utilise les
// factures réglées moins les avoirs, selon le calcul de overview() côté serveur.
const lastInvoices = computed(() => (props.invoices ?? []).slice().sort((a, b) =>
  Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 3))
const receipts = computed(() => {
  const today = new Date()
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1)
    return { label: date.toLocaleString('fr-FR', { month: 'short' }), cents: 0 }
  })
  for (const invoice of props.invoices ?? []) {
    if (!['payee', 'rapprochee'].includes(invoice.status)) continue
    const date = new Date(invoice.paidAt ?? invoice.issuedAt ?? invoice.createdAt)
    const offset = (today.getFullYear() - date.getFullYear()) * 12 + today.getMonth() - date.getMonth()
    const month = months[11 - offset]
    if (month) month.cents += invoice.kind === 'avoir' ? -invoice.amountCents : invoice.amountCents
  }
  const ceiling = Math.max(0, ...months.map(month => month.cents))
  const floor = Math.min(0, ...months.map(month => month.cents))
  const percent = (value: number) => 100 * value / (ceiling - floor || 1) + '%'
  return months.map(month => ({
    ...month,
    height: percent(Math.abs(month.cents)),
    bottom: percent(Math.min(month.cents, 0) - floor),
    axis: percent(-floor),
  }))
})
const breakdown = computed(() => {
  const entries = Object.entries(props.kpi.byPlan ?? {})
  const total = entries.reduce((sum, [, count]) => sum + count, 0)
  const colors: Record<string, string> = { decouverte: '#94a3b8', maker: 'var(--abs-teal)', classe_pro: 'var(--abs-amber)' }
  let end = 0
  return entries.map(([code, count]) => {
    const start = end
    const color = colors[code] ?? 'var(--abs-block-math)'
    end += total ? 100 * count / total : 0
    return {
      code, label: props.plans.find(plan => plan.code === code)?.name ?? code, count, color,
      share: end - start + '%', segment: `${color} ${start}% ${end}%`,
    }
  })
})
const donutFill = computed(() => breakdown.value.some(item => item.count)
  ? `conic-gradient(${breakdown.value.map(item => item.segment).join(', ')})`
  : 'var(--abs-line)')
</script>

<template>
  <div :class="$style.metrics">
    <div v-for="[label, value, caption] in metrics" :key="label" :class="$style.metric">
      <span>{{ label }}</span><strong>{{ value ?? '—' }}</strong><small>{{ caption }}</small>
    </div>
  </div>
  <div :class="$style.columns">
    <div :class="$style.stack">
      <section :class="$style.card">
        <div>
          <h3>Encaissements nets — 12 mois</h3>
          <p>Factures réglées moins les avoirs, en € TTC</p>
        </div>
        <div v-if="invoices" :class="$style.bars">
          <div v-for="(month, i) in receipts" :key="month.label" :class="$style.month"
            role="img" :aria-label="`${month.label} ${euros(month.cents)}`" :title="`${month.label} ${euros(month.cents)}`">
            <div :class="$style.scale" :style="{ '--axis': month.axis }">
              <i :data-negative="month.cents < 0" :style="{ height: month.height, bottom: month.bottom }">
                <b v-if="i === 11">{{ euros(month.cents) }}</b>
              </i>
            </div>
            <span>{{ i % 2 === 0 || i === 11 ? month.label : '' }}</span>
          </div>
        </div>
        <p v-else>Historique des paiements indisponible.</p>
        <p v-if="invoices" :class="$style.legend">
          Total sur 12 mois · {{ euros(receipts.reduce((sum, month) => sum + month.cents, 0)) }}
        </p>
      </section>
      <section :class="[$style.card, $style.movements]">
        <div><h3>Derniers mouvements</h3><p>Factures et avoirs les plus récents</p></div>
        <ul v-if="lastInvoices.length">
          <li v-for="invoice in lastInvoices" :key="invoice.id">
            <strong>{{ invoice.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ invoice.id }} — {{ euros(invoice.amountCents) }}</strong>
            <p>{{ new Date(invoice.createdAt).toLocaleDateString('fr-FR') }} · {{ invoice.status === 'rapprochee' ? 'rapprochée' : invoice.status === 'payee' ? 'payée' : invoice.status.replaceAll('_', ' ') }}</p>
          </li>
        </ul>
        <p v-else>{{ invoices ? 'Aucun mouvement enregistré.' : 'Historique indisponible.' }}</p>
      </section>
      <button type="button" :class="$style.button" @click="$emit('export')">Exporter CSV</button>
    </div>
    <div :class="$style.stack">
      <section :class="$style.card">
        <div><h3>Répartition par plan</h3><p>{{ kpi.users }} comptes au total · {{ kpi.subscriptions }} {{ kpi.subscriptions === 1 ? 'abonné actif' : 'abonnés actifs' }}</p></div>
        <div :class="$style.donut">
          <i :style="{ background: donutFill }" aria-hidden="true" />
          <div><strong>{{ kpi.subscriptions }}</strong><p>{{ kpi.subscriptions === 1 ? 'abonnement' : 'abonnements' }}</p></div>
        </div>
        <ul :class="$style.split" aria-label="Abonnés par plan">
          <li v-for="item in breakdown" :key="item.code">
            <i :style="{ background: item.color }" />
            {{ item.label }} <strong>{{ item.count }}</strong>
            <div :class="$style.track" aria-hidden="true"><i :style="{ width: item.share }" /></div>
          </li>
          <li v-if="kpi.trials != null">
            <i :class="$style.trialDot" />
            Essais en cours <strong>{{ kpi.trials }}</strong>
          </li>
        </ul>
      </section>
      <section :class="[$style.card, $style.alerts]">
        <div><h3>Alertes</h3><p>À traiter en priorité</p></div>
        <ul>
          <li><strong>Paiements en échec</strong><p>{{ kpi.unpaid ?? 0 }} en attente de règlement</p></li>
          <li><strong>Factures Abby en attente</strong><p>{{ kpi.pendingAbby ?? 0 }} à traiter</p></li>
        </ul>
        <button v-if="!readOnly" type="button" :class="$style.button" @click="$emit('retry')">Relancer l’émission Abby</button>
      </section>
    </div>
  </div>
</template>

<style module>
.metrics, .card {
  border-radius: 16px;
  background: var(--abs-surface);
  border: 1px solid var(--abs-line);
  padding: 28px;
  display: grid;
  gap: 16px;
}
.metrics { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; padding-inline: 32px; }
.metric { padding-inline: 24px; display: grid; align-content: start; gap: 4px; font-size: 12px; line-height: 17px; position: relative; }
.metric + .metric::before { content: ''; position: absolute; inset: 0 auto auto 0; width: 1px; height: 72px; background: var(--abs-line); }
.metric span { font-weight: 700; color: var(--abs-muted); }
.metric strong { font-size: 30px; line-height: 42px; font-weight: 800; }
.metric small { color: var(--admin-positive); font-weight: 600; font-size: 12px; }
.columns, .stack { display: grid; gap: var(--admin-gap); align-items: start; grid-template-columns: minmax(0, 1fr); }
.columns { grid-template-columns: minmax(0, 1fr) min(400px, 37%); }
.stack:last-child { padding-top: 64px; }
.card h3 { font-size: 17px; line-height: 24px; font-weight: 700; }
.card p { font-size: 13px; line-height: 18px; color: var(--abs-muted); margin: 2px 0 0; }
.card ul { list-style: none; margin: 0; padding: 0; }
.card li { padding: 16px 0; }
.card li + li { border-top: 1px solid var(--abs-line); }
.card li strong { font-weight: 600; }
.alerts { border-color: color-mix(in srgb, var(--abs-danger) 35%, var(--abs-surface)); }
.movements { padding-left: 72px; }
.movements li { padding-block: 14px; }
.movements li + li { padding-top: 32px; margin-top: 16px; }
.bars { display: flex; gap: 14px; margin-right: 14px; height: 240px; padding-top: 38px; }
.month { display: grid; grid-template-rows: 1fr 15px; gap: 6px; flex: 1; text-align: center; min-width: 0; }
.month span, .card .legend { font-size: 11px; color: var(--abs-muted); }
.month span { white-space: nowrap; }
.scale { position: relative; }
.scale::before, .scale i { position: absolute; left: 0; right: 0; border-radius: 6px; }
.scale::before { content: ''; bottom: var(--axis); height: 2px; background: var(--abs-line); }
.scale i { background: var(--abs-teal); }
.month:last-child i { background: var(--abs-amber); }
.scale b {
  position: absolute;
  bottom: calc(100% + 6px);
  right: 0;
  white-space: nowrap;
  color: var(--abs-amber-soft);
  font-style: normal;
  font-size: 12px;
}
.trialDot { background: #38bdf8; }
.scale i[data-negative="true"] { background: var(--abs-danger); }
.card .legend { font-family: var(--abs-font-code); line-height: 15px; margin: 0; }
.donut { display: flex; align-items: center; gap: 20px; }
.donut i { position: relative; width: 130px; aspect-ratio: 1; border-radius: 50%; }
.donut i::before { content: ''; position: absolute; inset: 20%; background: var(--abs-surface); border-radius: 50%; }
.donut strong { font-size: 28px; font-weight: 800; }
.donut p { font-size: 12px; }
.split li { display: flex; align-items: center; gap: 10px; font-size: 13px; padding: 25px 0; }
.split li:first-child { padding-top: 10px; }
.split li:last-child { padding-bottom: 10px; }
.split li > i { width: 12px; height: 12px; border-radius: 3px; }
.split strong { margin-left: auto; }
.track { display: none; }
.button { border: 1px solid var(--abs-line); color: var(--abs-text); border-radius: 10px; padding: 11px; font-weight: 600; background: var(--abs-surface); }
.button:hover { background: var(--abs-amber-bg); }
@media (max-width: 1330px) {
  .metric { padding-inline: 12px; }
  .metric strong { font-size: 24px; line-height: 34px; }
  .movements { padding-left: 27px; }
  .bars { gap: 8px; margin-right: 0; }
}
@media (max-width: 1140px) {
  .columns { grid-template-columns: minmax(0, 1fr); }
  .stack:last-child { padding-top: 0; }
  .metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 0; gap: 12px; border: 0; background: transparent; }
  .metric { border-radius: 16px; background: var(--abs-surface); border: 1px solid var(--abs-line); padding: 14px 16px; gap: 2px; }
  .metric + .metric::before { display: none; }
}
@media (max-width: 760px) {
  .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 14px; align-items: start; }
  .metric:last-child:nth-child(odd) { width: min(190px, 100% + 17px); }
  .scale b { display: none; }
  .card { padding: 16px; gap: 12px; }
  .card h3 { font-size: 16px; line-height: 22px; }
  .card li { padding-block: 12px; }
  .card li:first-child { padding-top: 0; }
  .card li:last-child { padding-bottom: 0; }
  .movements li + li { margin: 0; }
  .bars { height: 134px; padding-top: 0; gap: 8px; }
  .month { grid-template-rows: 1fr 27px; }
  .month span { font-size: 10px; display: flex; justify-content: center; min-width: 0; }
  .scale i { border-radius: 4px; background: var(--admin-bar); }
  .month:last-child i { background: light-dark(var(--abs-amber-strong), var(--abs-amber)); }
  .card .legend { padding-top: 12px; border-top: 1px solid var(--abs-line); font: 13px/18px var(--abs-font); color: var(--abs-muted); }
  .donut, .split li > i { display: none; }
  .split li { flex-wrap: wrap; gap: 6px; }
  .track { display: flex; width: 100%; background: var(--abs-surface-2); height: 8px; border-radius: 8px; }
  .track i { background: light-dark(var(--abs-amber-strong), var(--abs-amber)); border-radius: inherit; }
  .alerts { border-color: var(--abs-line); }
}
@media (max-width: 360px) {
  .metric strong { font-size: 20px; }
  .bars { gap: 5px; }
  .month span { font-size: 9px; }
}
</style>
