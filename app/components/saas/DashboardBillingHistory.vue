<script setup lang="ts">
import { computed } from 'vue'
import ui from '~/assets/css/dashboard.module.css'

export interface DashboardInvoice {
  id: number
  kind: string
  amountCents: number
  grossCents?: number | null
  discountLabel?: string | null
  status: string
  createdAt: string
  paidAt?: string | null
  issuedAt?: string | null
  abbyInvoiceId?: string | null
  creditForInvoiceId?: number | null
}
const props = defineProps<{
  invoices: DashboardInvoice[]
  recent?: boolean
  nextDate?: string | null
}>()

const euros = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' €'
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
const dateOf = (invoice: DashboardInvoice) => invoice.issuedAt || invoice.paidAt || invoice.createdAt
const visibleInvoices = computed(() => {
  const sorted = [...props.invoices].sort((a, b) => Date.parse(dateOf(b)) - Date.parse(dateOf(a)) || b.id - a.id)
  return props.recent ? sorted.slice(0, 2) : sorted
})
function status(invoice: DashboardInvoice) {
  if (invoice.kind === 'avoir') return invoice.abbyInvoiceId ? 'Émis' : 'En attente'
  if (invoice.amountCents === 0 && invoice.abbyInvoiceId) return 'Soldée'
  return invoice.paidAt || invoice.status === 'rapprochee' ? 'Payée' : 'En attente'
}
</script>

<template>
  <section :class="ui.panel">
    <div v-if="recent">
      <h3 :class="ui.title">Factures récentes</h3>
      <p :class="ui.muted">Détail complet et PDF dans la vue « Factures »</p>
    </div>
    <p v-if="!invoices.length" :class="ui.muted">Aucune facture pour le moment.</p>
    <ul v-if="invoices.length || nextDate" :class="$style.list">
      <li v-for="invoice in visibleInvoices" :key="invoice.id" :class="$style.item">
        <strong :class="$style.date">{{ dateFormat.format(new Date(dateOf(invoice))) }} · {{ invoice.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ invoice.id }}</strong>
        <span :class="[ui.muted, $style.detail]">
          <template v-if="invoice.discountLabel && invoice.grossCents && invoice.grossCents > invoice.amountCents">
            Sous-total TTC {{ euros(invoice.grossCents) }} · {{ invoice.discountLabel }}{{ !invoice.amountCents ? ' 100 %' : '' }} −{{ euros(invoice.grossCents - invoice.amountCents) }} ·
          </template>
          <template v-if="!invoice.abbyInvoiceId">{{ invoice.kind === 'avoir' ? 'Avoir' : 'Facture' }} en cours d’émission</template>
          <template v-else-if="invoice.creditForInvoiceId">Avoir sur la facture #{{ invoice.creditForInvoiceId }}</template>
          <template v-else>{{ invoice.kind === 'avoir' ? 'Avoir' : 'Facture' }} Abby · montant TTC</template>
        </span>
        <span :class="[ui.badge, status(invoice) !== 'En attente' && ui.success, $style.status]">{{ status(invoice) }}</span>
        <strong :class="$style.amount">{{ euros(invoice.amountCents) }}</strong>
        <a v-if="!recent && invoice.abbyInvoiceId" :class="[ui.secondary, $style.pdf]" :href="`/api/me/invoices/${invoice.id}/pdf`"
          :aria-label="`PDF · ${invoice.kind === 'avoir' ? 'Avoir' : 'Facture'} #${invoice.id}`" title="Télécharger le PDF Abby">
          <img src="/figma-dashboard/pdf.svg" alt="" />
        </a>
      </li>
      <li v-if="nextDate" :class="$style.item">
        <strong :class="$style.date">{{ dateFormat.format(new Date(nextDate)) }}</strong>
        <span :class="[ui.muted, $style.detail]">Prochaine échéance prévue</span>
        <span :class="[ui.badge, $style.status, $style.upcoming]">À venir</span>
      </li>
    </ul>
    <NuxtLink v-if="recent" to="/dashboard/factures" :class="[ui.secondary, $style.all]">Toutes mes factures →</NuxtLink>
  </section>
</template>

<style module>
.list { list-style: none; padding: 0; margin: 0; }
.item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) repeat(3, auto);
  grid-template-areas: "date status amount pdf" "detail status amount pdf";
  align-items: center;
  justify-items: start;
  gap: 2px 0;
  padding-block: 30px;
}
.item:first-child { padding-top: 14px; }
.item:last-child { padding-bottom: 14px; }
.item + .item { border-top: 1px solid var(--saas-line); }
.date { grid-area: date; font-size: 14px; font-weight: 600; }
.detail { grid-area: detail; }
.status { grid-area: status; margin-left: 16px; }
.status.upcoming { background: light-dark(#fef3c7, #392900); color: light-dark(#92400e, #fcd34d); }
.amount { grid-area: amount; margin-left: 16px; font-size: 15px; white-space: nowrap; }
a.pdf { grid-area: pdf; margin-left: 16px; min-height: 38px; padding: 8px 16px; }
.all { justify-self: start; }
@media (max-width: 800px) {
  .item {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "date date amount" "detail detail detail" "status pdf pdf";
    gap: 6px 8px;
    padding-block: 12px;
  }
  .item:first-child { padding-top: 0; }
  .item:last-child { padding-bottom: 0; }
  .amount { font-size: 14px; }
  .amount, .status, a.pdf { margin-left: 0; }
  a.pdf { min-height: 48px; }
  a.all { justify-self: stretch; background: transparent; border-color: transparent; color: var(--saas-link); }
}
</style>
