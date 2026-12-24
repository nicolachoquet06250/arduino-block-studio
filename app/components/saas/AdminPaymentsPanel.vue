<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { computed } from 'vue'
import { isPaidPlanActive } from '#shared/saas/billing'
import { canAdminWrite, type AdminRole } from '#shared/saas/permissions'
import { planByCode } from '#shared/saas/plans'
import type { DashboardInvoice } from './DashboardBillingHistory.vue'
import ui from '~/assets/css/dashboard.module.css'

export interface AdminAccount { id: number, displayName: string }
interface Subscription {
  id: number
  userId: number
  email?: string
  planCode: string
  status: string
  billingPeriod: string
  currentPeriodEnd?: string | null
  trialEndsAt?: string | null
  cancelAt?: string | null
  stripeSubscriptionId?: string | null
  updatedAt: string
}
interface Invoice extends DashboardInvoice {
  userId: number
  subscriptionId?: number | null
  currency: string
  abbyLastError?: string | null
}
export interface AdminBilling { subscriptions: Subscription[], invoices: Invoice[] }

const props = defineProps<{
  subs: AdminBilling | null
  users: AdminAccount[]
  role: AdminRole
  readOnly: boolean
  stripeMode?: 'test' | 'live' | 'dev' | null
}>()
defineEmits<{ retry: [] }>()

const dateFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long' })
const date = (value: string) => dateFormat.format(new Date(value))
const names = computed(() => new Map(props.users.map(user => [String(user.id), user.displayName])))
const canManage = computed(() => !props.readOnly && canAdminWrite(props.role, 'subscriptions'))
const active = computed(() => props.subs?.subscriptions.filter(s => s.billingPeriod !== 'interne' && isPaidPlanActive(s.status)).length ?? 0)
const unpaid = computed(() => props.subs?.subscriptions.filter(s => s.status === 'impaye').length ?? 0)
const pending = computed(() => props.subs?.invoices.some(i => !i.abbyInvoiceId && ['en_attente', 'a_reprendre'].includes(i.status)))

const invoices = computed(() => [...(props.subs?.invoices ?? [])].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)))
// Le tarif actuel du plan peut avoir changé depuis le dernier règlement.
const lastPayments = computed(() => {
  const payments = new Map<string, Invoice>()
  for (const invoice of invoices.value) {
    if (invoice.kind !== 'facture' || !invoice.subscriptionId || !invoice.paidAt) continue
    const id = String(invoice.subscriptionId)
    const previous = payments.get(id)
    if (!previous?.paidAt || Date.parse(invoice.paidAt) > Date.parse(previous.paidAt)) payments.set(id, invoice)
  }
  return payments
})
function amount(invoice: Invoice) {
  return (invoice.amountCents / 100).toLocaleString('fr-FR', { style: 'currency', currency: invoice.currency || 'EUR' })
}
function description(sub: Subscription, includeEmail: boolean) {
  const last = lastPayments.value.get(String(sub.id))
  const parts = [includeEmail && sub.email, last && `dernier paiement de ${amount(last)}`]
  if (sub.cancelAt && isPaidPlanActive(sub.status)) parts.push('fin le ' + date(sub.cancelAt))
  else if (sub.status === 'essai' && sub.trialEndsAt) parts.push('fin de l’essai le ' + date(sub.trialEndsAt))
  else if (sub.status === 'actif' && sub.currentPeriodEnd) parts.push('renouvellement le ' + date(sub.currentPeriodEnd))
  return parts.filter(Boolean).join(' · ')
}
const statuses: Record<string, string> = {
  actif: 'Actif', essai: 'Essai', annule: 'Annulé', pause: 'En pause',
  impaye: 'Paiement échoué', en_attente: 'En attente', a_reprendre: 'À reprendre',
  rapprochee: 'Rapprochée', payee: 'Payée', programme: 'Annulation programmée',
}
function invoiceStatus(invoice: Invoice) {
  if (invoice.kind === 'avoir' && invoice.status === 'rapprochee') return 'Rapproché'
  if (invoice.kind === 'avoir' && invoice.status === 'payee') return 'Payé'
  return statuses[invoice.status] ?? invoice.status
}
function stripeUrl(sub: Subscription) {
  if (!canManage.value || !sub.stripeSubscriptionId || !/^sub_[A-Za-z0-9]+$/.test(sub.stripeSubscriptionId)) return
  if (props.stripeMode !== 'test' && props.stripeMode !== 'live') return
  const prefix = props.stripeMode === 'test' ? '/test' : ''
  return `https://dashboard.stripe.com${prefix}/subscriptions/${encodeURIComponent(sub.stripeSubscriptionId)}`
}
const subscriptions = computed(() => props.subs?.subscriptions.map(sub => {
  const name = names.value.get(String(sub.userId))
  return {
    id: sub.id,
    account: name || sub.email || 'Compte #' + sub.userId,
    plan: planByCode(sub.planCode).name + ' ' + sub.billingPeriod,
    details: description(sub, Boolean(name && name !== sub.email)),
    status: sub.cancelAt && isPaidPlanActive(sub.status) ? 'programme' : sub.status,
    stripe: stripeUrl(sub),
  }
}))
</script>

<template>
  <section :class="ui.stack">
    <div>
      <AdminViewTitle>Abonnements &amp; paiements</AdminViewTitle>
      <p v-if="subs" :class="ui.subtitle">
        {{ active }} abonnement{{ active === 1 ? '' : 's' }} actif{{ active === 1 ? '' : 's' }} hors accès internes
        · {{ unpaid }} paiement{{ unpaid === 1 ? '' : 's' }} en échec
        · remboursements gérés dans Stripe
      </p>
    </div>
    <p v-if="!subs" :class="ui.muted">Les données de facturation sont indisponibles.</p>
    <template v-else>
      <section :class="ui.panel">
        <h3 :class="[ui.title, $style.mobile]">Abonnements</h3>
        <p v-if="!subs.subscriptions.length" :class="ui.muted">Aucun abonnement pour le moment.</p>
        <ul v-else :class="$style.list" aria-label="Abonnements">
          <li v-for="sub in subscriptions" :key="sub.id">
            <div :class="$style.details">
              <strong>{{ sub.account }} — {{ sub.plan }}</strong>
              <p v-if="sub.details" :class="ui.muted">{{ sub.details }}</p>
            </div>
            <div :class="[ui.actions, $style.actions]">
              <span :class="[ui.badge, $style.badge]" :data-status="sub.status">{{ statuses[sub.status] ?? sub.status }}</span>
              <a v-if="sub.stripe" :class="ui.secondary" :href="sub.stripe" target="_blank" rel="noopener noreferrer"
                :aria-label="'Gérer dans Stripe · ' + sub.account + ' (nouvel onglet)'">Gérer dans Stripe</a>
            </div>
          </li>
        </ul>
      </section>
      <section :class="ui.panel">
        <div :class="ui.row">
          <h3 :class="ui.title">Factures et avoirs</h3>
          <button v-if="pending && canManage" type="button" :class="ui.secondary" @click="$emit('retry')">
            Relancer l’émission Abby
          </button>
        </div>
        <p v-if="!invoices.length" :class="ui.muted">Aucune facture pour le moment.</p>
        <ul v-else :class="$style.list" aria-label="Factures et avoirs">
          <li v-for="invoice in invoices" :key="invoice.id">
            <div :class="$style.details">
              <strong>{{ invoice.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ invoice.id }} · {{ amount(invoice) }}</strong>
              <p :class="ui.muted">{{ date(invoice.issuedAt || invoice.createdAt) }} · {{ names.get(String(invoice.userId)) || 'Compte #' + invoice.userId }}</p>
              <p v-if="invoice.abbyLastError" :class="$style.warning">{{ invoice.abbyLastError }}</p>
            </div>
            <span :class="[ui.badge, $style.badge]" :data-status="invoice.status">{{ invoiceStatus(invoice) }}</span>
          </li>
        </ul>
      </section>
    </template>
  </section>
</template>

<style module>
.mobile { display: none; }
.list { display: grid; min-width: 0; list-style: none; }
.list li { display: flex; align-items: center; gap: 16px; padding: 14px 0; }
.list li + li { border-top: 1px solid var(--dash-divider); padding-top: 30px; margin-top: 16px; }
.details { display: grid; flex: 1; min-width: 0; gap: 2px; }
.details strong { font-weight: 600; }
div.actions { gap: 16px; }
.actions a { padding: 8px 16px; min-height: 36px; }
.badge[data-status] { background: light-dark(#fef3c7, var(--pending, #3a2a05)); color: light-dark(#92400e, #fcd34d); }
.badge:is([data-status="actif"], [data-status="rapprochee"], [data-status="payee"]) { background: light-dark(#dcfce7, #052e16); color: light-dark(#166534, #86efac); }
.badge:is([data-status="impaye"], [data-status="a_reprendre"]) { background: light-dark(#fee2e2, #450a0a); color: light-dark(#991b1b, #fca5a5); }
.warning { color: var(--saas-error); font-size: 13px; }
@media (min-width: 801px) {
  .badge[data-status="essai"] { background: light-dark(#e0f2fe, #082f49); color: light-dark(#075985, #7dd3fc); }
}
@media (max-width: 800px) {
  .mobile { display: block; }
  .list li { align-items: start; flex-direction: column; padding: 0; gap: 6px; }
  .list li + li { margin-top: 12px; padding-top: 12px; }
  .details { gap: 6px; }
  .details p { font-size: 12.5px; line-height: 18px; }
  div.actions { gap: 8px; }
  .actions a { padding-block: 13px; min-height: 46px; }
  .badge { --pending: #451a03; }
}
</style>
