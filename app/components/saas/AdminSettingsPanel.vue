<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { MAX_TRIAL_DAYS, validateTrialDays, type Pricing } from '#shared/saas/pricing'
import AdminSwitchIcon from './AdminSwitchIcon.vue'
import ui from '~/assets/css/dashboard.module.css'

const props = defineProps<{
  pricing: Pricing | null
  owner: boolean
  readOnly: boolean
  canFlags: boolean
  stripeMode?: string | null
}>()
const emit = defineEmits<{
  save: [trialDays: number]
  navigate: [tab: 'plans' | 'flags']
}>()
const writable = computed(() => !!props.pricing && props.owner && !props.readOnly)
const days = ref<number | ''>('')
const daysInput = ref<HTMLInputElement>()
let previousDays: number | '' = ''
watch(() => props.pricing, pricing => {
  days.value = pricing?.trialDays ?? ''
  previousDays = ''
}, { immediate: true })

// Le serveur ne stocke qu'une durée. Désactiver l'essai revient à enregistrer zéro.
async function toggleTrial() {
  if (!writable.value) return
  if (days.value === 0) {
    days.value = previousDays
    await nextTick()
    daysInput.value?.focus()
  } else {
    previousDays = days.value
    days.value = 0
  }
}
function save() {
  if (writable.value && days.value !== '' && !validateTrialDays(days.value)) emit('save', days.value)
}
</script>

<template>
  <section :class="ui.stack">
    <div>
      <h2 :class="ui.pageTitle">Paramètres plateforme</h2>
      <p :class="ui.subtitle">Réglages généraux de la plateforme. Seul le propriétaire peut modifier la durée d’essai. Chaque changement est inscrit au journal d’audit.</p>
    </div>
    <form :class="ui.stack" @submit.prevent="save">
      <section :class="ui.panel">
        <h3 :class="[ui.title, $style.mobileTitle]">Réglages généraux</h3>
        <div :class="$style.setting">
          <strong>Essai gratuit des plans payants</strong>
          <p v-if="pricing" :class="ui.muted">
            Valeur effective · {{ pricing.trialDays }} {{ pricing.trialDays > 1 ? 'jours' : 'jour' }}
            · {{ pricing.trialSource === 'base' ? 'Base de données' : 'Variable d’environnement NUXT_STRIPE_TRIAL_DAYS' }}
          </p>
          <p v-else :class="ui.muted">Durée d’essai indisponible.</p>
          <button v-if="pricing" type="button" role="switch" aria-label="Essai gratuit des plans payants"
            :aria-checked="days !== 0" :disabled="!writable" :class="$style.toggle" @click="toggleTrial">
            <AdminSwitchIcon :active="days !== 0" />
          </button>
        </div>
        <div :class="$style.setting">
          <strong>Plans &amp; prix</strong>
          <p :class="ui.muted">Prix Stripe et plafonds par plan<template v-if="pricing"> · {{ pricing.pricesSource === 'base' ? 'Base de données' : 'Valeurs proposées' }}</template></p>
          <button type="button" :class="ui.link" @click="emit('navigate', 'plans')">Ouvrir les plans</button>
        </div>
        <div v-if="canFlags" :class="$style.setting">
          <strong>Fonctionnalités par plan</strong>
          <p :class="ui.muted">Accès aux fonctionnalités pour chaque formule d’abonnement.</p>
          <button type="button" :class="ui.link" @click="emit('navigate', 'flags')">Ouvrir les feature flags</button>
        </div>
        <div :class="$style.setting">
          <strong>Inscriptions, relances de paiement et maintenance</strong>
          <p :class="ui.muted">Ces paramètres ne sont pas modifiables depuis l’administration.</p>
        </div>
      </section>

      <section :class="[ui.panel, $style.billing]">
        <div>
          <h3 :class="ui.title">Facturation</h3>
          <p :class="ui.muted">L’émetteur des factures et le code TVA Abby sont configurés hors de l’administration.</p>
        </div>
        <div :class="$style.fields">
          <label :class="ui.field">Jours d’essai (0 = aucun essai)
            <input ref="daysInput" v-model.number="days" type="number" min="0" :max="MAX_TRIAL_DAYS"
              step="1" required :disabled="!writable" placeholder="Indiquez une durée" />
          </label>
          <label v-if="stripeMode" :class="ui.field">Environnement Stripe
            <input :value="stripeMode === 'dev' ? 'Démonstration locale' : stripeMode === 'live' ? 'Production' : 'Test'" readonly />
          </label>
        </div>
        <button v-if="writable" :class="[ui.primary, $style.save]">Enregistrer les jours d’essai</button>
      </section>
    </form>
  </section>
</template>

<style module>
.mobileTitle { display:none; }
.setting { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:2px 16px; }
.setting + .setting { border-top:1px solid var(--dash-divider); padding-top:16px; }
.setting strong { font-weight:600; }
.setting p { grid-column:1; }
.setting button { grid-column:2; grid-row:1/3; }
.toggle { display:grid; align-items:center; }
.fields { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr)); gap:20px; }
.fields input { height:44px; }
.save { justify-self:start; }
@media (min-width:1101px) {
  section.billing { padding-left:72px; }
}
@media (max-width:800px) {
  .mobileTitle { display:block; }
  .setting { gap:6px 10px; }
  .setting + .setting { padding-top:12px; }
  .setting p { grid-column:1/-1; }
  .setting button { grid-column:1/-1; grid-row:3; justify-self:start; min-height:32px; }
  .setting button.toggle { grid-column:2; grid-row:1; }
  .fields { grid-template-columns:minmax(0,1fr); gap:12px; }
  .fields label + label { padding-top:12px; border-top:1px solid var(--dash-divider); }
  .fields input { border-radius:10px; padding-inline:12px; }
  button.save { justify-self:stretch; background:light-dark(#b45309,#d97706); }
}
</style>
