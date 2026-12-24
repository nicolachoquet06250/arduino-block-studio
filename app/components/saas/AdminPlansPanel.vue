<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { dbBoolean, formatPrice, type SaasPlan } from '#shared/saas/plans'
import { stripePriceLabel, type Pricing, type StripePriceOption } from '#shared/saas/pricing'
import ui from '~/assets/css/dashboard.module.css'

type Plan = Pick<SaasPlan, 'code' | 'name' | 'maxCloudProjects' | 'maxHistoryVersions' | 'classesEnabled'> & { id: number }
interface StripeCatalog {
  mode: string
  dashboardUrl: string
  error?: string | null
  prices: StripePriceOption[]
  selections: { planCode: string, period: string, status: string, productUrl: string | null }[]
}
const props = defineProps<{
  plans: Plan[]
  pricing: Pricing | null
  stripeCatalog: StripeCatalog | null
  owner: boolean
  readOnly: boolean
}>()
const emit = defineEmits<{ save: [value: { id: number, name: string, body: Record<string, unknown> }] }>()

const periods = [
  { key: 'stripePriceMonthlyId', label: 'mensuel', interval: 'month' },
  { key: 'stripePriceYearlyId', label: 'annuel', interval: 'year' },
] as const
const prices = computed(() => periods.map(period => ({
  ...period,
  options: (props.stripeCatalog?.prices ?? []).filter(price => price.interval === period.interval),
})))
const canPrice = computed(() => props.owner && !props.readOnly && !!props.stripeCatalog && !props.stripeCatalog.error)
const optionLabel = (price: StripePriceOption) =>
  stripePriceLabel(price) + (price.taxBehavior && price.taxBehavior !== 'inclusive' ? ' · taxe : ' + price.taxBehavior : '')
const currentLabel = (options: StripePriceOption[], id: string) => {
  const price = options.find(item => item.id === id)
  return price ? optionLabel(price) : id
}
function draft(plan: Plan) {
  const pricing = props.pricing?.plans.find(item => item.code === plan.code)
  const selections = props.stripeCatalog?.selections.filter(item => item.planCode === plan.code) ?? []
  return {
    ...plan, pricing,
    stripePriceMonthlyId: pricing?.stripePriceMonthlyId ?? '',
    stripePriceYearlyId: pricing?.stripePriceYearlyId ?? '',
    archived: selections.some(item => item.status === 'archive'),
    productUrl: selections.find(item => item.productUrl)?.productUrl,
  }
}
type Draft = ReturnType<typeof draft>
const drafts = ref<Draft[]>([])
watch([() => props.plans, () => props.pricing, () => props.stripeCatalog], (_, [previous, previousPricing]) => {
  // Après un PATCH, le parent recharge tout le catalogue. Garder les saisies
  // des autres formulaires si leur valeur en base n'a pas changé entre-temps.
  drafts.value = props.plans.map(plan => {
    const next = draft(plan)
    const current = drafts.value.find(item => item.id === plan.id)
    const original = previous?.find(item => item.id === plan.id)
    if (!current || !original || props.readOnly) return next
    for (const key of ['maxCloudProjects', 'maxHistoryVersions'] as const) {
      if (original[key] === plan[key]) next[key] = current[key]
    }
    const before = previousPricing?.plans.find(item => item.code === plan.code)
    for (const { key } of periods) {
      if (canPrice.value && before?.[key] === next.pricing?.[key]) next[key] = current[key]
    }
    return next
  })
}, { immediate: true })

// Le champ nombre vidé vaut une chaîne vide. Zéro reste un plafond explicite.
const limit = (value: number | null | '') => value === '' ? null : value
function save(plan: Draft) {
  if (props.readOnly) return
  const body: Record<string, unknown> = {
    maxCloudProjects: limit(plan.maxCloudProjects),
    maxHistoryVersions: limit(plan.maxHistoryVersions),
  }
  if (plan.code !== 'decouverte' && canPrice.value) {
    body.stripePriceMonthlyId = plan.stripePriceMonthlyId
    body.stripePriceYearlyId = plan.stripePriceYearlyId
  }
  emit('save', { id: plan.id, name: plan.name, body })
}
</script>

<template>
  <section :class="ui.stack">
    <div>
      <h2 :class="ui.pageTitle">Plans &amp; prix</h2>
      <p :class="ui.subtitle">Les tarifs et les limites sont repris sur l’accueil, la page d’abonnement et dans l’application. Les abonnés gardent leur prix jusqu’à un changement d’offre ou une nouvelle souscription.</p>
    </div>
    <p v-if="stripeCatalog?.error" :class="ui.error" role="alert">{{ stripeCatalog.error }}</p>
    <div v-if="drafts.length" :class="$style.plans">
      <form v-for="plan in drafts" :key="plan.id" :class="[ui.panel, $style.plan, { [$style.featured]: plan.code === 'maker' }]"
        :aria-label="plan.name" @submit.prevent="save(plan)">
        <div :class="ui.row">
          <h3 :class="ui.title">{{ plan.name }}</h3>
          <span v-if="plan.code === 'maker'" :class="[ui.badge, $style.popular]">Le plus choisi</span>
        </div>
        <div :class="$style.pair">
          <label v-for="period in prices" :key="period.key" :class="ui.field">Prix {{ period.label }} TTC (€)
            <input v-if="plan.code === 'decouverte'" value="0" readonly title="Plan gratuit verrouillé" />
            <select v-else v-model="plan[period.key]" :disabled="!canPrice" required
              :title="currentLabel(period.options, plan[period.key])" :aria-label="'Prix Stripe ' + period.label + ' ' + plan.name">
              <option value="" disabled>Choisir un prix {{ period.label }} actif…</option>
              <option v-if="plan[period.key] && !period.options.some(option => option.id === plan[period.key])"
                :value="plan[period.key]" disabled>{{ plan[period.key] }} — {{ stripeCatalog?.error ? 'indisponible' : 'archivé ou introuvable' }}</option>
              <option v-for="price in period.options" :key="price.id" :value="price.id">{{ optionLabel(price) }}</option>
            </select>
          </label>
        </div>
        <div :class="$style.pair">
          <label :class="ui.field">Projets max
            <input v-model.number="plan.maxCloudProjects" type="number" min="0" placeholder="Illimités" :readonly="readOnly" />
          </label>
          <label :class="ui.field">Versions max
            <input v-model.number="plan.maxHistoryVersions" type="number" min="0" placeholder="Illimitées" :readonly="readOnly" />
          </label>
        </div>
        <div :class="$style.pair">
          <label :class="ui.field">Espaces classe<input :value="dbBoolean(plan.classesEnabled) ? 'Inclus' : 'Non inclus'" readonly /></label>
          <label :class="ui.field">Essai (jours)<input :value="plan.code === 'decouverte' ? '—' : pricing?.trialDays ?? '—'" readonly /></label>
        </div>
        <template v-if="plan.pricing && plan.code !== 'decouverte'">
          <p v-if="plan.archived" role="alert" :class="ui.error">Prix archivé ou introuvable dans Stripe. Sélectionnez un prix actif.</p>
          <p :class="ui.muted">
            Tarifs publics TTC · {{ formatPrice(plan.pricing.priceMonthlyCents) }}/mois · {{ formatPrice(plan.pricing.priceYearlyCents) }}/an
            <template v-if="plan.pricing.stripePriceSource === 'environnement'"> · Prix issus des variables d’environnement. Enregistrez pour les conserver en base.</template>
            <template v-else-if="plan.pricing.stripePriceSource === 'aucun'"> · Paiement indisponible jusqu’à la sélection des prix Stripe.</template>
            <br v-if="plan.productUrl" />
            <a v-if="plan.productUrl" :href="plan.productUrl" target="_blank" rel="noopener noreferrer">Modifier ce produit dans Stripe ↗</a>
          </p>
        </template>
        <button v-if="!readOnly" :class="ui.primary">Enregistrer les modifications</button>
      </form>
    </div>
    <p v-else :class="ui.muted">Aucun plan disponible.</p>
    <div :class="ui.muted">
      <p>Un plafond vide correspond à un quota illimité. Seul le propriétaire peut sélectionner les prix actifs du catalogue Stripe.</p>
      <a :href="stripeCatalog?.dashboardUrl ?? 'https://dashboard.stripe.com/products'" target="_blank"
        rel="noopener noreferrer" data-stripe-products-link>Ouvrir les produits et prix dans Stripe<template v-if="stripeCatalog?.mode"> ({{ stripeCatalog.mode === 'dev' ? 'démonstration locale' : 'mode ' + stripeCatalog.mode }})</template> ↗</a>
    </div>
  </section>
</template>

<style module>
.plans { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:24px; align-items:start; }
.pair { display:grid; grid-template-columns:minmax(0,1fr); gap:16px; }
.plan :is(input, select) { height:44px; text-overflow:ellipsis; }
@media (min-width:1101px) {
  .plan:first-child { margin-top:48px; }
  .plan:last-child { margin-top:96px; }
  .plan.featured { border:2.5px solid #14b8a6; }
  .plan .popular { background:#14b8a6; color:white; }
}
@media (max-width:1100px) {
  .plans { grid-template-columns:minmax(0,1fr); gap:14px; }
  .pair { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
  .pair + .pair { border-top:1px solid var(--dash-divider); padding-top:12px; }
  .plan :is(input, select) { border-radius:10px; padding-inline:12px; }
  .plan .popular { background:light-dark(#fef3c7,#451a03); color:light-dark(#b45309,#fbbf24); }
}
@media (max-width:800px) {
  .plan button { background:light-dark(#b45309,#d97706); }
}
</style>
