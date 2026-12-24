<script setup lang="ts">
import AdminViewTitle from './AdminViewTitle.vue'
import { nextTick, ref, watch } from 'vue'
import { dbBoolean, formatPrice } from '#shared/saas/plans'
import { PROMO_STATUS_LABELS, type PromoLike, type PromoStatus } from '#shared/saas/promoCode'
import ui from '~/assets/css/dashboard.module.css'

interface Person { id: number, displayName: string, email: string }
interface Promo extends PromoLike {
  id: number
  status: PromoStatus
  assignedUser?: Pick<Person, 'displayName' | 'email'> | null
  stripePromotionCodeId?: string | null
  stripeActive?: unknown
  stripeSyncError?: string | null
}
const props = defineProps<{ promos: Promo[], users: Person[], readOnly?: boolean }>()
const emit = defineEmits<{
  create: [payload: PromoLike]
  toggle: [promo: Promo]
  cancel: [promo: Promo]
}>()
const emptyForm = () => ({
  code: '', kind: 'percent', percentOff: 20, amountEuros: 5, scope: 'global',
  assignedUserId: '', expiresAt: '', maxRedemptions: '',
})
const form = ref(emptyForm())
const creating = ref(false)
const codeInput = ref<HTMLInputElement>()
const submittedCode = ref('')
async function openForm() {
  form.value = emptyForm()
  submittedCode.value = ''
  creating.value = true
  await nextTick()
  codeInput.value?.focus()
}
function submit() {
  const values = form.value
  if (props.readOnly || (values.scope === 'assigne' && !values.assignedUserId)) return
  submittedCode.value = values.code.trim().toUpperCase()
  emit('create', {
    code: submittedCode.value,
    percentOff: values.kind === 'percent' ? values.percentOff : null,
    amountOffCents: values.kind === 'amount' ? Math.round(values.amountEuros * 100) : null,
    assignedUserId: values.scope === 'assigne' ? Number(values.assignedUserId) : null,
    expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : null,
    maxRedemptions: values.maxRedemptions ? Number(values.maxRedemptions) : null,
  })
}
watch(() => props.promos, promos => {
  if (promos.some(promo => promo.code === submittedCode.value)) creating.value = false
})
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })
</script>

<template>
  <section :class="ui.stack">
    <div>
      <AdminViewTitle>Codes promo</AdminViewTitle>
      <p :class="ui.subtitle">Réductions sur la première échéance, avec date de fin et plafond d’utilisation</p>
    </div>
    <div :class="[ui.panel, $style.container]">
      <div :class="[ui.panel, $style.content]">
        <h3 :class="[ui.title, $style.mobileTitle]">Codes</h3>
        <ul v-if="promos.length" :class="[ui.list, $style.codes]">
          <li v-for="promo in promos" :key="promo.id">
            <div :class="$style.identity">
              <strong>{{ promo.code }}</strong>
              <p :class="ui.muted">
                <template v-if="promo.percentOff">−{{ promo.percentOff }} %</template>
                <template v-else-if="promo.amountOffCents">−{{ formatPrice(promo.amountOffCents) }}</template>
                <span v-if="promo.assignedUser"> · assigné à {{ promo.assignedUser.displayName }} ({{ promo.assignedUser.email }})</span>
                <span v-else> · global</span>
                · {{ promo.timesRedeemed ?? 0 }}<template v-if="promo.maxRedemptions">/{{ promo.maxRedemptions }}</template>
                {{ (promo.maxRedemptions ?? promo.timesRedeemed ?? 0) > 1 ? 'utilisations' : 'utilisation' }}
                <template v-if="promo.expiresAt"> · jusqu’au {{ date.format(new Date(promo.expiresAt)) }}</template>
                <template v-else> · sans date de fin</template>
                · <span>Stripe : {{ promo.stripePromotionCodeId ? (dbBoolean(promo.stripeActive) ? 'actif' : 'inactif') : 'non synchronisé' }}</span>
              </p>
              <p v-if="promo.stripeSyncError" role="alert" :class="ui.error">Erreur de synchronisation · {{ promo.stripeSyncError }}</p>
            </div>
            <div :class="[ui.actions, $style.actions]">
              <span :class="promo.status === 'actif' ? ui.success : [ui.badge, $style.inactive]">
                {{ PROMO_STATUS_LABELS[promo.status] ?? promo.status }}
              </span>
              <button v-if="!readOnly && ['actif', 'inactif'].includes(promo.status)" :class="ui.secondary"
                type="button" @click="emit('toggle', promo)">{{ promo.status === 'actif' ? 'Désactiver' : 'Réactiver' }}</button>
              <button v-if="!readOnly && promo.status !== 'annule'" :class="$style.danger"
                type="button" @click="emit('cancel', promo)">Annuler définitivement</button>
            </div>
          </li>
        </ul>
        <p v-else :class="ui.muted">Aucun code promo pour le moment.</p>
      </div>
      <button v-if="!readOnly && !creating" type="button" :class="[ui.primary, $style.create]" @click="openForm">+ Nouveau code promo</button>
    </div>
    <form v-if="!readOnly && creating" :class="ui.panel" @submit.prevent="submit">
      <h3 :class="ui.title">Nouveau code promo</h3>
      <p :class="ui.muted">Un code global est valable pour tous les comptes. Un code assigné est réservé à la personne choisie, y compris dans Stripe.</p>
      <div :class="$style.fields">
        <label :class="ui.field">Code<input ref="codeInput" v-model="form.code" placeholder="BIENVENUE20" minlength="3" maxlength="64" required /></label>
        <label :class="ui.field">Remise
          <select v-model="form.kind"><option value="percent">Pourcentage</option><option value="amount">Montant €</option></select>
        </label>
        <label v-if="form.kind === 'percent'" :class="ui.field">Pourcentage<input v-model.number="form.percentOff" type="number" min="1" max="100" required /></label>
        <label v-else :class="ui.field">Montant (€)<input v-model.number="form.amountEuros" type="number" min="0.01" step="0.01" required /></label>
        <label :class="ui.field">Portée
          <select v-model="form.scope">
            <option value="global">Global</option>
            <option value="assigne" :disabled="!users.length">Assigné à une personne</option>
          </select>
        </label>
        <label v-if="form.scope === 'assigne'" :class="ui.field">Personne assignée
          <select v-model="form.assignedUserId" required>
            <option value="" disabled>Choisir la personne…</option>
            <option v-for="user in users" :key="user.id" :value="user.id">{{ user.displayName }} ({{ user.email }})</option>
          </select>
        </label>
        <label :class="ui.field">Date de péremption (optionnel)<input v-model="form.expiresAt" type="date" /></label>
        <label :class="ui.field">Utilisations max (optionnel)<input v-model="form.maxRedemptions" type="number" min="1" /></label>
      </div>
      <div :class="ui.actions">
        <button :class="ui.primary">Créer le code promo</button>
        <button type="button" :class="ui.secondary" @click="creating = false">Annuler</button>
      </div>
    </form>
  </section>
</template>

<style module>
.mobileTitle { display:none; }
ul.codes { list-style:none; }
ul.codes li { padding-block:30px; }
ul.codes li:first-child { padding-top:14px; }
ul.codes li:last-child { padding-bottom:14px; }
.identity { min-width:0; flex:1 1 270px; display:grid; gap:2px; }
.identity strong { font-family:var(--mono); font-size:16px; font-weight:700; }
.actions span { text-transform:capitalize; }
.actions .inactive { color:var(--saas-muted); background:light-dark(#f1f5f9,#16203a); }
.actions .danger { color:var(--saas-error); font-size:13px; font-weight:600; min-height:38px; }
.danger:hover { text-decoration:underline; }
.fields { display:grid; gap:16px; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); }
.create { justify-self:start; }
@media (min-width:801px) {
  div.container { display:contents; }
  .actions { gap:16px; }
  .actions button { padding:8px 16px; min-height:38px; }
  .actions .danger { padding-inline:0; }
}
@media (max-width:800px) {
  div.content { display:contents; }
  .mobileTitle { display:block; }
  ul.codes li { display:grid; grid-template-columns:minmax(0,1fr); gap:6px; padding-block:12px; }
  ul.codes li:first-child { padding-top:0; }
  ul.codes li:last-child { padding-bottom:0; }
  .identity { gap:6px; }
  .identity strong { font-family:inherit; font-size:14px; font-weight:600; }
  .actions { gap:8px; }
  .actions .inactive { background:light-dark(#f1f5f9,#1b2740); }
  button.create { justify-self:stretch; background:light-dark(#b45309,#d97706); }
}
</style>
