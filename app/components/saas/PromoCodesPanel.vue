<script setup lang="ts">
// Codes promo admin (demande Nicolas 2026-12-18) : globaux ou
// assignés à une personne, péremption, annulation, état Stripe
// synchronisé affiché. Section plate, lignes séparées, aucune carte
// imbriquée.
import { ref } from 'vue'
defineProps<{ promos: any[], users: any[], readOnly?: boolean }>()
const emit = defineEmits<{
  create: [payload: any]
  toggle: [promo: any]
  cancel: [promo: any]
}>()
const editing = ref(false)
const form = ref({ code: '', kind: 'percent', percentOff: 20, amountEuros: 5, scope: 'global', assignedUserId: 0, expiresAt: '', maxRedemptions: '' })
function submit() {
  emit('create', {
    code: form.value.code.trim().toUpperCase(),
    percentOff: form.value.kind === 'percent' ? form.value.percentOff : null,
    amountOffCents: form.value.kind === 'amount' ? Math.round(form.value.amountEuros * 100) : null,
    assignedUserId: form.value.scope === 'assigne' ? form.value.assignedUserId || null : null,
    expiresAt: form.value.expiresAt ? new Date(form.value.expiresAt).toISOString() : null,
    maxRedemptions: form.value.maxRedemptions ? Number(form.value.maxRedemptions) : null,
  })
  form.value.code = ''
}
const statusLabel: Record<string, string> = { actif: 'actif', inactif: 'désactivé', expire: 'expiré', annule: 'annulé', epuise: 'épuisé' }
const discount = (p: any) => p.percentOff ? `-${p.percentOff} %` : p.amountOffCents ? `-${(p.amountOffCents / 100).toFixed(2).replace('.', ',')} €` : ''
const date = (v: string) => v ? new Date(v).toLocaleDateString('fr-FR') : ''
</script>
<template>
  <div :class="$style.wrap">
    <h3 :class="$style.title">Codes</h3>
    <ul v-if="promos.length" :class="$style.list">
      <li v-for="p in promos" :key="p.id">
        <div :class="$style.main">
          <strong :class="$style.code">{{ p.code }}</strong> <span>{{ discount(p) }}</span>
          <span v-if="p.assignedUser">assigné à {{ p.assignedUser.displayName }} ({{ p.assignedUser.email }})</span>
          <span v-else>global</span>
          <span>{{ p.timesRedeemed }} usage(s)<template v-if="p.maxRedemptions"> / {{ p.maxRedemptions }}</template></span>
          <span v-if="p.expiresAt">expire le {{ date(p.expiresAt) }}</span>
          <span>Stripe : {{ p.stripePromotionCodeId ? (p.stripeActive ? 'actif' : 'inactif') : 'non synchronisé' }}</span>
          <span v-if="p.stripeSyncError" :class="$style.error">Erreur de synchronisation : {{ p.stripeSyncError }}</span>
        </div>
        <div :class="$style.actions">
          <span :class="$style.badge" :data-state="p.status">{{ statusLabel[p.status] ?? p.status }}</span>
          <button v-if="!readOnly && p.status === 'actif'" type="button" @click="emit('toggle', p)">Désactiver</button>
          <button v-else-if="!readOnly && p.status === 'inactif'" type="button" @click="emit('toggle', p)">Activer</button>
          <button v-if="!readOnly && p.status !== 'annule'" type="button" :class="$style.danger" @click="emit('cancel', p)">Annuler définitivement</button>
        </div>
      </li>
    </ul>
    <p v-else :class="$style.muted">Aucun code promo pour le moment.</p>
    <button v-if="!readOnly" type="button" :class="$style.primary" aria-controls="promo-form" :aria-expanded="editing" @click="editing = !editing">
      {{ editing ? 'Fermer le formulaire' : '+ Nouveau code promo' }}
    </button>
    <form v-if="!readOnly && editing" id="promo-form" :class="$style.form" @submit.prevent="submit">
      <label>Code<input v-model="form.code" placeholder="BIENVENUE20" required /></label>
      <label>Remise
        <select v-model="form.kind"><option value="percent">Pourcentage</option><option value="amount">Montant €</option></select>
      </label>
      <label v-if="form.kind === 'percent'">Pourcentage<input v-model.number="form.percentOff" type="number" min="1" max="100" required /></label>
      <label v-else>Montant (€)<input v-model.number="form.amountEuros" type="number" min="0.01" step="0.01" required /></label>
      <label>Portée
        <select v-model="form.scope"><option value="global">Global</option><option value="assigne">Assigné à une personne</option></select>
      </label>
      <label v-if="form.scope === 'assigne'">Personne assignée
        <select v-model.number="form.assignedUserId" required>
          <option :value="0" disabled>Choisir la personne…</option>
          <option v-for="u in users" :key="u.id" :value="u.id">{{ u.displayName }} ({{ u.email }})</option>
        </select>
      </label>
      <label>Date de péremption (optionnel)<input v-model="form.expiresAt" type="date" /></label>
      <label>Utilisations max (optionnel)<input v-model="form.maxRedemptions" type="number" min="1" /></label>
      <button :class="$style.primary">Créer le code promo</button>
    </form>
    <p v-if="editing || readOnly" :class="$style.muted">Codes <strong>globaux</strong> (tout le monde) ou <strong>assignés à une seule personne</strong> (refus serveur et restriction Stripe si un autre compte tente de l'utiliser). Péremption optionnelle, annulation manuelle définitive. Chaque activation, désactivation et annulation est répercutée dans Stripe avant de changer le statut ici.</p>
  </div>
</template>
<style module src="./adminControls.css"></style>
