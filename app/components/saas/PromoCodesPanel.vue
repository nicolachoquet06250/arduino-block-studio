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
    <p :class="$style.muted">Codes <strong>globaux</strong> (tout le monde) ou <strong>assignés à une seule personne</strong> (refus serveur et restriction Stripe si un autre compte tente de l'utiliser). Péremption optionnelle, annulation manuelle définitive. Chaque activation, désactivation et annulation est répercutée dans Stripe avant de changer le statut ici.</p>
    <form v-if="!readOnly" :class="$style.form" @submit.prevent="submit">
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
    <ul :class="$style.list">
      <li v-for="p in promos" :key="p.id">
        <div :class="$style.main">
          <strong>{{ p.code }}</strong> <span>{{ discount(p) }}</span>
          <span :class="$style.badge">{{ statusLabel[p.status] ?? p.status }}</span>
          <span v-if="p.assignedUser">assigné à {{ p.assignedUser.displayName }} ({{ p.assignedUser.email }})</span>
          <span v-else>global</span>
          <span>{{ p.timesRedeemed }} usage(s)<template v-if="p.maxRedemptions"> / {{ p.maxRedemptions }}</template></span>
          <span v-if="p.expiresAt">expire le {{ date(p.expiresAt) }}</span>
          <span>Stripe : {{ p.stripePromotionCodeId ? (p.stripeActive ? 'actif' : 'inactif') : 'non synchronisé' }}</span>
          <span v-if="p.stripeSyncError" :class="$style.error">Erreur de synchronisation : {{ p.stripeSyncError }}</span>
        </div>
        <div :class="$style.actions">
          <button v-if="!readOnly && p.status === 'actif'" type="button" @click="emit('toggle', p)">Désactiver</button>
          <button v-else-if="!readOnly && p.status === 'inactif'" type="button" @click="emit('toggle', p)">Activer</button>
          <button v-if="!readOnly && p.status !== 'annule'" type="button" :class="$style.danger" @click="emit('cancel', p)">Annuler définitivement</button>
        </div>
      </li>
    </ul>
    <p v-if="!promos.length">Aucun code promo pour le moment.</p>
  </div>
</template>
<style module>
.wrap { display: grid; gap: 18px; }
.muted { color: var(--saas-muted, var(--abs-muted)); line-height: 1.65; max-width: 900px; }
.form { display: flex; flex-wrap: wrap; gap: 14px; align-items: end; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label, var(--abs-line)); }
.form input, .form select { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 11px 14px; color: var(--saas-fg, #e6f4f1); min-height: 46px; }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 800; border: 0; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.list { display: grid; list-style: none; padding: 0; margin: 0; }
.list li { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 16px 4px; }
.main { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; color: var(--saas-muted, var(--abs-muted)); }
.main strong { color: var(--saas-fg, var(--abs-text)); letter-spacing: .04em; }
.badge { border: 1px solid #1d5a55; color: var(--saas-link, var(--abs-accent-soft)); border-radius: 999px; padding: 3px 10px; font-size: 13px; font-weight: 700; }
.actions { display: flex; gap: 10px; flex-wrap: wrap; }
.actions button { border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 10px 14px; background: transparent; color: var(--saas-label, var(--abs-line)); cursor: pointer; min-height: 44px; }
.actions .danger { color: var(--saas-error, #fca5a5); border-color: var(--saas-error, #7f1d1d); }
.error { color: var(--saas-error, #fca5a5); }
</style>
