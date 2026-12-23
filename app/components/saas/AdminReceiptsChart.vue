<script setup lang="ts">
import { computed } from 'vue'
import { formatPrice } from '#shared/saas/plans'
import type { AdminBilling } from './AdminPaymentsPanel.vue'
import ui from '~/assets/css/dashboard.module.css'

const props = defineProps<{ invoices?: AdminBilling['invoices'], today: Date }>()
const timeZone = 'Europe/Paris'
const yearMonth = new Intl.DateTimeFormat('fr-FR', { timeZone, year: 'numeric', month: '2-digit' })
const shortMonth = new Intl.DateTimeFormat('fr-FR', { timeZone, month: 'short' })
const fullMonth = new Intl.DateTimeFormat('fr-FR', { timeZone, month: 'long', year: 'numeric' })

// Même périmètre que le cumul des encaissements dans overview(), ventilé par mois civil.
const series = computed(() => {
  const [month, year] = yearMonth.format(props.today).split('/')
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(Number(year), Number(month) - 12 + i, 15))
    return { key: yearMonth.format(date), label: shortMonth.format(date), name: fullMonth.format(date), cents: 0 }
  })
  for (const invoice of props.invoices ?? []) {
    if (!['rapprochee', 'payee'].includes(invoice.status) || !['facture', 'avoir'].includes(invoice.kind)) continue
    if (invoice.currency && invoice.currency.toUpperCase() !== 'EUR') continue
    const key = yearMonth.format(new Date(invoice.paidAt || invoice.issuedAt || invoice.createdAt))
    const entry = months.find(m => m.key === key)
    if (entry) entry.cents += invoice.kind === 'avoir' ? -invoice.amountCents : invoice.amountCents
  }
  const values = months.map(m => m.cents)
  const min = Math.min(0, ...values)
  const range = Math.max(0, ...values) - min || 1
  return {
    total: formatPrice(values.reduce((sum, amount) => sum + amount, 0)),
    baseline: -min / range * 100 + '%',
    months: months.map(m => ({
      ...m,
      value: formatPrice(m.cents),
      height: Math.abs(m.cents) / range * 100 + '%',
      bottom: (Math.min(0, m.cents) - min) / range * 100 + '%',
    })),
  }
})
</script>

<template>
  <figure :class="ui.panel">
    <div>
      <h3 :class="ui.title">Encaissements nets — 12 mois</h3>
      <p v-if="invoices" :class="ui.muted">En € TTC · {{ series.months[0]?.name }} à {{ series.months[11]?.name }}</p>
    </div>
    <p v-if="!invoices" :class="ui.muted">Historique de facturation indisponible.</p>
    <template v-else>
      <ol :class="$style.graph" aria-label="Encaissements mensuels, avoirs déduits" :style="{ '--zero': series.baseline }">
        <li v-for="(month, index) in series.months" :key="month.key" :title="month.name + ' · ' + month.value">
          <span :class="$style.srOnly">{{ month.name }} · {{ month.value }}</span>
          <div :class="$style.track" aria-hidden="true">
            <div :class="$style.bar" :data-negative="month.cents < 0" :style="{ height: month.height, bottom: month.bottom }" />
            <strong v-if="index === 11">{{ month.value }}</strong>
          </div>
          <span aria-hidden="true">{{ index % 2 === 0 || index === 11 ? month.label : '' }}</span>
        </li>
      </ol>
      <figcaption :class="$style.caption">Total sur 12 mois · {{ series.total }}</figcaption>
    </template>
  </figure>
</template>

<style module>
.graph {
  --gap: 14px;
  max-width: 600px;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--gap);
  padding-top: 37px;
  list-style: none;
  color: var(--saas-muted);
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
}
.srOnly { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.graph li { display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr); }
.track { position: relative; height: 180px; }
.track::before { content: ''; position: absolute; bottom: var(--zero); left: 0; width: calc(100% + var(--gap)); border-bottom: 1px solid var(--dash-divider); }
.graph li:last-child .track::before { width: 100%; }
.bar { position: absolute; width: 100%; background: #14b8a6; border-radius: 6px; }
.graph li:last-child .bar { background: #d97706; }
.track strong { position: absolute; right: 0; bottom: calc(100% + 6px); color: light-dark(#b45309, #fbbf24); font-size: 12px; }
.graph li .bar[data-negative="true"] { background: var(--saas-error); }
.graph .bar[data-negative="true"] + strong { color: var(--saas-error); }
.caption { color: var(--saas-muted); font: 11px/1.4 var(--mono); }
@media (max-width: 800px) {
  .graph { --gap: 6px; max-width: none; padding-top: 0; font-size: 10px; }
  .track { height: 100px; }
  .bar { border-radius: 4px; background: light-dark(#fde68a,#92400e); }
  .graph li:last-child .bar { background: light-dark(#b45309,#d97706); }
  .track strong { display: none; }
  .caption { border-top: 1px solid var(--dash-divider); padding-top: 12px; font: inherit; font-size: 13px; }
}
</style>
