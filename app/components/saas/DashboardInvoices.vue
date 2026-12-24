<script setup lang="ts">
import ui from '~/assets/css/dashboard.module.css'
import DashboardBillingHistory, { type DashboardInvoice } from './DashboardBillingHistory.vue'

defineProps<{ saving?: boolean, invoices: DashboardInvoice[], nextDate?: string | null }>()
defineEmits<{ save: [] }>()
const profile = defineModel<{
  billingName: string
  billingVatNumber: string
  billingAddress: string
  billingAddressLine2: string
  billingPostalCode: string
  billingCity: string
  billingState: string
  billingCountry: string
  email: string
}>({ required: true })
</script>

<template>
  <section :class="ui.stack">
    <div>
      <h2 :class="ui.pageTitle">Mes factures</h2>
      <p :class="ui.subtitle">Retrouvez vos factures et avoirs en PDF, avec le détail HT, TVA et TTC.</p>
    </div>
    <DashboardBillingHistory :invoices="invoices" :next-date="nextDate" />
    <form :class="[ui.panel, $style.form]" @submit.prevent="$emit('save')">
      <div>
        <h3 :class="ui.title">Informations de facturation</h3>
        <p :class="ui.muted">Nom et adresse qui apparaîtront sur vos prochaines factures</p>
      </div>
      <div :class="$style.fields">
        <label :class="ui.field">Nom / établissement<input v-model="profile.billingName" autocomplete="organization" /></label>
        <label :class="ui.field">N° de TVA (optionnel)<input v-model="profile.billingVatNumber" placeholder="FR00 000000000" /></label>
        <DashboardAddress v-model="profile" :saving="saving" />
        <label :class="ui.field">Email d’envoi des factures<input :value="profile.email" type="email" readonly /></label>
      </div>
      <button :class="ui.primary" type="submit">Enregistrer</button>
    </form>
  </section>
</template>

<style module>
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 20px; }
form.form { padding-left: 72px; }
.form button { justify-self: start; }
@media (max-width: 800px) {
  .fields { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .fields > label + label { border-top: 1px solid var(--saas-line); padding-top: 12px; }
  form.form { padding-left: 16px; }
  .form button { justify-self: stretch; }
}
</style>
