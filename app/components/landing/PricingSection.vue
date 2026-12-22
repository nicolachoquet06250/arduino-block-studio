<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useFetch } from '#imports'
import { formatPrice, planFeatureLines } from '#shared/saas/plans'
import { annualDiscountPercent, mergePlanPrices, type PublicPlanPrice } from '#shared/saas/pricing'

const props = defineProps<{ exclusiveFaq?: boolean }>()

// Les cartes, le récapitulatif annuel et le comparatif lisent tous le
// même catalogue, y compris les plafonds personnalisés (ADR-0031/0033).
const { data: pricingData } = useFetch('/api/pricing')
const pricing = computed(() => mergePlanPrices(pricingData.value?.plans).plans)
const trialDays = computed(() => pricingData.value?.trialDays ?? 14)
interface PricingSession {
  plan: { code: string }
  isOwner: boolean
  subscription: { status: string, billingPeriod: string } | null
  trial: { eligible: boolean }
}
const session = ref<PricingSession | null>(null)
onMounted(async () => {
  try { session.value = await $fetch<PricingSession>('/api/auth/session') } catch { session.value = null }
})
const connected = computed(() => !!session.value)
const isOwner = computed(() => !!session.value?.isOwner)
const currentPlanCode = computed(() => session.value?.plan?.code ?? null)
// Abonnement payant en cours (ADR-0036) : changer de plan/période met à
// jour le même abonnement, effet immédiat avec prorata, sans nouvel
// essai ni second abonnement. Le bouton « Plan actuel » ne vaut que
// pour le plan ET la période exacts en cours.
const activePaidSub = computed(() => connected.value && !isOwner.value
  && ['maker', 'classe_pro'].includes(currentPlanCode.value ?? '')
  && ['actif', 'essai', 'impaye'].includes(session.value?.subscription?.status ?? ''))
const currentPeriod = computed(() => session.value?.subscription?.billingPeriod ?? 'mensuel')
// Déconnecté : l'essai est proposé (éligibilité vérifiée au Checkout).
// Connecté : seulement si le serveur dit l'essai encore disponible.
const trialOffered = computed(() => trialDays.value > 0 && !activePaidSub.value
  && (!connected.value || (!isOwner.value && session.value?.trial?.eligible !== false)))
const trialLabel = computed(() => trialDays.value === 1 ? '1 jour' : `${trialDays.value} jours`)
const annualLabel = computed(() => {
  const discounts = pricing.value.filter(plan => plan.code !== 'decouverte')
    .map(plan => annualDiscountPercent(plan.priceMonthlyCents, plan.priceYearlyCents))
  // N'annoncer une remise commune que si elle s'applique aux deux offres.
  const discount = discounts[0] ?? 0
  return discount > 0 && discounts.every(value => value === discount) ? `Annuel −${discount} %` : 'Annuel'
})
const period = ref<'mensuel' | 'annuel'>('mensuel')
const unlimitedProjects = computed(() => pricing.value.every(plan => plan.code === 'decouverte' || plan.maxCloudProjects == null))
function planDescription(plan: PublicPlanPrice) {
  if (plan.code === 'decouverte') return 'Pour découvrir l’éditeur et faire vos premiers montages.'
  if (plan.code === 'classe_pro') return plan.classesEnabled
    ? 'Pour enseigner et travailler à plusieurs, élèves inclus.'
    : 'Pour travailler sur vos projets et personnaliser le titre de l’éditeur.'
  return plan.maxCloudProjects === null
    ? 'Pour créer sans limite et retrouver vos projets partout.'
    : 'Pour créer et retrouver vos projets partout.'
}

const importLabel = 'Import .ino et .hex'
function cardFeatures(plan: PublicPlanPrice) {
  const { included, excluded } = planFeatureLines(plan)
  // Les outils de base et l'import sont regroupés sur l'offre classe.
  // Le tableau détaille les différences entre les trois offres.
  const features = plan.code === 'classe_pro'
    ? ['Éditeur, compilation et import', ...included.slice(2).filter(label => label !== importLabel)]
    : included
  return [
    ...features.map(label => ({ label, enabled: true })),
    ...excluded
      .filter(label => label !== 'Suffixe personnalisé du titre'
        && (plan.code !== 'maker' || label !== 'Espaces classe et élèves'))
      .map(label => ({ label, enabled: false })),
  ]
}

const cards = computed(() => pricing.value.map((plan) => {
  const isCurrent = connected.value && currentPlanCode.value === plan.code
  const isCurrentExact = isCurrent && (!activePaidSub.value || period.value === currentPeriod.value)
  const paid = plan.code !== 'decouverte'
  let cta: string
  let note: string
  let href: string | null
  if (isOwner.value) {
    cta = isCurrent ? 'Plan actuel — propriétaire' : 'Inclus'
    note = isCurrent ? 'Plan interne gratuit et sans limites' : 'Inclus dans votre plan propriétaire'
    href = null
  } else if (isCurrentExact) {
    cta = 'Plan actuel'
    note = paid ? 'Votre abonnement en cours' : 'Votre plan gratuit en cours'
    href = null
  } else if (!paid) {
    cta = connected.value ? 'Gérer mon abonnement' : 'Commencer gratuitement'
    note = 'Sans carte bancaire, sans limite de durée'
    href = connected.value ? '/dashboard/abonnement' : '/inscription'
  } else if (activePaidSub.value) {
    cta = isCurrent ? `Passer en ${period.value}` : `Changer pour ${plan.name}`
    note = 'Changement immédiat avec prorata Stripe · sans nouvel essai'
    href = `/dashboard/abonnement?plan=${plan.code}&periode=${period.value}`
  } else {
    cta = trialOffered.value ? `Essayer ${trialLabel.value} gratuitement` : `Passer à ${plan.name}`
    note = trialOffered.value
      ? `${trialLabel.value} d’essai, sans carte · annulation en 1 clic`
      : connected.value && trialDays.value > 0
        ? 'Essai unique déjà utilisé · sans engagement · annulation en 1 clic'
        : 'Sans engagement · annulation en 1 clic'
    href = connected.value
      ? `/dashboard/abonnement?plan=${plan.code}&periode=${period.value}`
      : `/inscription?plan=${plan.code}&periode=${period.value}`
  }
  return {
    plan, hot: plan.code === 'maker', desc: planDescription(plan),
    features: cardFeatures(plan), cta, note, href,
    perMonth: period.value === 'mensuel' ? plan.priceMonthlyCents : Math.round(plan.priceYearlyCents / 12),
    billed: !paid ? 'Gratuit pour toujours'
      : period.value === 'mensuel' ? `Facturé ${formatPrice(plan.priceMonthlyCents)} TTC chaque mois`
        : `Soit ${formatPrice(plan.priceYearlyCents)} TTC facturés une fois par an`,
  }
}))

interface ComparisonRow {
  label: string
  caption?: string
  imports?: boolean
  value: (plan: PublicPlanPrice) => boolean | string | number
}
const comparison: ComparisonRow[] = [
  { label: 'Éditeur par blocs, simulateur, câblage', value: () => true },
  { label: 'Compilation + téléversement USB', value: () => true },
  { label: 'Projets', caption: 'stockage cloud synchronisé', value: plan => plan.maxCloudProjects ?? 'Illimités' },
  { label: 'Historique de versions', value: plan => plan.maxHistoryVersions == null ? 'Illimité' : `${plan.maxHistoryVersions} versions` },
  {
    label: 'Import', imports: true,
    value: (plan) => {
      const imports = plan.code !== 'decouverte'
      if (imports === plan.sharingEnabled) return imports
      return imports ? 'Import seul' : 'Partage seul'
    },
  },
  { label: 'Espaces classe et élèves', value: plan => plan.classesEnabled },
  { label: 'Support', value: plan => plan.prioritySupport ? 'Prioritaire' : 'Communauté' },
]
const rows = computed(() => comparison.map(row => ({ ...row, values: pricing.value.map(row.value) })))

const faq = computed(() => {
  const questions = [
    ['Puis-je annuler quand je veux ?', 'Oui, en un clic depuis « Mon abonnement », sans justification. Vous gardez l’accès payant jusqu’à la fin de la période réglée, puis votre compte repasse en Découverte. Vos projets restent exportables en .ino.'],
    trialDays.value > 0
      ? [`Comment fonctionne l’essai de ${trialLabel.value} ?`,
        connected.value && !trialOffered.value && !isOwner.value
          ? 'L’essai gratuit est unique par compte et vous l’avez déjà utilisé. Un changement de plan ou un retour après annulation ne le redonne pas.'
          : `Activez Maker ou Classe & Pro sans carte, une seule fois par compte. Après ${trialLabel.value}, abonnez-vous ou continuez gratuitement en Découverte.`]
      : ['Y a-t-il un essai gratuit ?', 'Aucun essai n’est proposé actuellement. Découverte reste gratuit sans limite de durée et les offres payantes sont sans engagement.'],
    ['Et si je suis enseignant, mes élèves paient-ils ?', pricing.value.some(plan => plan.code === 'classe_pro' && plan.classesEnabled)
      ? 'Non. Avec Classe & Pro, vos élèves rejoignent votre espace à l’aide du code de classe que vous leur communiquez. Ils n’ont besoin ni d’un abonnement payant ni d’une carte bancaire pour participer.'
      : 'Les offres donnant accès aux espaces classe sont indiquées dans le comparatif. Les élèves invités n’ont pas besoin d’un abonnement payant.'],
    ['Les prix incluent-ils la TVA ?', 'Oui, tous les prix affichés sont TTC. Vous pouvez retrouver vos factures avec le détail du montant HT, de la TVA et du total TTC dans votre espace.'],
  ]
  if (props.exclusiveFaq || activePaidSub.value) {
    questions.push(['Puis-je changer de plan ou de période ?', 'Oui, à tout moment depuis « Mon abonnement ». Le changement est immédiat, dans les deux sens, sur le même abonnement (jamais de second abonnement). Stripe applique un prorata. Un passage à l’offre supérieure est facturé tout de suite pour le reste de la période, un passage à l’offre inférieure est crédité sur vos prochaines factures. Aucun nouvel essai n’est accordé. Pendant un essai en cours, sa date de fin ne change pas et rien n’est prélevé avant.'])
  }
  return questions
})
</script>

<template>
  <section id="tarifs" :class="$style.pricing" aria-labelledby="pricing-title">
    <h2 id="pricing-title">Commencez gratuitement, <span>évoluez quand vous voulez</span></h2>
    <p :class="$style.sub">L’éditeur, le simulateur, la compilation et le téléversement restent gratuits. L’abonnement ajoute le cloud : projets <template v-if="unlimitedProjects">illimités et </template>synchronisés, historique de versions, partage et espaces classe. Prix TTC, sans engagement<template v-if="trialOffered">, essai de {{ trialLabel }} sans carte</template>.</p>
    <div :class="period === 'annuel' && $style.annual">
      <h3 v-if="period === 'annuel'">Tarifs — {{ annualLabel }}</h3>
      <div :class="$style.toggle" role="group" aria-label="Période de facturation">
        <button type="button" :aria-pressed="period === 'mensuel'" @click="period = 'mensuel'">Mensuel</button>
        <button type="button" :aria-pressed="period === 'annuel'" @click="period = 'annuel'">{{ annualLabel }}</button>
      </div>
      <template v-if="period === 'annuel'">
        <div v-for="card in cards" :key="card.plan.code" :class="$style.annualRow">
          <div>
            <strong>{{ card.plan.name }}</strong>
            <p :class="$style.billed">{{ card.billed }}</p>
          </div>
          <p>{{ formatPrice(card.perMonth) }} / mois</p>
        </div>
        <p :class="$style.billed">Les fonctionnalités de chaque offre restent identiques à celles du tarif mensuel.</p>
      </template>
    </div>

    <div :class="$style.plans">
      <article v-for="card in cards" :key="card.plan.code" :class="[$style.plan, card.hot && $style.hot]">
        <div :class="$style.tag" aria-hidden="true">
          <span>{{ card.plan.name }}<template v-if="card.hot"> — le plus choisi</template></span>
          <span v-if="card.hot" :class="$style.badge">Le plus choisi</span>
        </div>
        <h3 :class="$style.name">{{ card.plan.name }}</h3>
        <p :class="$style.desc">{{ card.desc }}</p>
        <p :class="$style.price">{{ formatPrice(card.perMonth) }} / mois</p>
        <p :class="$style.billed">{{ card.billed }}</p>
        <ul>
          <li v-for="{ label, enabled } in card.features" :key="label" :class="!enabled && $style.off">
            <span :class="$style.indicator" role="img" :aria-label="enabled ? 'Inclus' : 'Non inclus'">{{ enabled ? '✓' : '—' }}</span>
            <span v-if="label === importLabel" :class="$style.imports">
              Import
              <img :src="enabled ? '/figma-public/ino-alt.svg' : '/figma-public/ino.svg'" width="16" height="16" alt=".ino" />
              <img :src="enabled ? '/figma-public/hex-alt.svg' : '/figma-public/hex.svg'" width="16" height="16" alt=".hex" />
            </span>
            <template v-else>{{ label }}</template>
          </li>
        </ul>
        <button v-if="!card.href" type="button" :class="$style.cta" disabled aria-disabled="true">{{ card.cta }}</button>
        <NuxtLink v-else :class="$style.cta" :to="card.href">{{ card.cta }}</NuxtLink>
        <p :class="$style.note">{{ card.note }}</p>
      </article>
    </div>

    <div :class="$style.details">
      <table :class="$style.comparison" aria-label="Comparatif détaillé">
        <thead>
          <tr>
            <th scope="col">Comparatif détaillé</th>
            <th v-for="plan in pricing" :key="plan.code" scope="col">{{ plan.name }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label">
            <th scope="row">
              {{ row.label }}
              <template v-if="row.imports">
                <span :class="$style.imports">
                  <img src="/figma-public/ino-alt.svg" width="16" height="16" alt=".ino" />
                  <img src="/figma-public/hex-alt.svg" width="16" height="16" alt=".hex" />
                </span>, partage par lien
              </template>
              <small v-if="row.caption">{{ row.caption }}</small>
            </th>
            <td v-for="(value, index) in row.values" :key="index">
              <span v-if="typeof value === 'boolean'" role="img" :aria-label="value ? 'Inclus' : 'Non inclus'"
                :class="value ? $style.indicator : $style.off">{{ value ? '✓' : '—' }}</span>
              <template v-else>{{ value }}</template>
            </td>
          </tr>
        </tbody>
      </table>
      <h3 :class="$style.faqTitle">Questions sur les prix</h3>
      <details v-for="[q, a] in faq" :key="q" :name="exclusiveFaq ? 'faq-prix' : undefined" :open="!exclusiveFaq" :class="$style.faqItem">
        <summary :class="$style.faqQuestion">
          <span>{{ q }}</span>
          <span :class="$style.faqMarker" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </span>
        </summary>
        <p :class="$style.faqAnswer">{{ a }}</p>
      </details>
    </div>
  </section>
</template>

<style module>
.pricing {
  --fg: light-dark(#0f172a, #e8eef7);
  --surface: light-dark(#fff, #141e33);
  --subtle: light-dark(#64748b, #9fb0c3);
  --divider: light-dark(#e2e8f0, #1b2740);
  --line: light-dark(#cbd5e1, #2c3d59);
  --highlight: #14b8a6;
  background: var(--bg);
  color: var(--fg);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: 72px min(4.4444vw, 64px) 72px min(7.7778vw, 112px);
  scroll-margin-top: 18px;
  overflow-wrap: anywhere;
}
.pricing :where(p) { margin: 0; }
.pricing h2 { font-size: 34px; line-height: 48px; font-weight: 800; text-align: center; }
.pricing h2 span { color: var(--cta); margin-inline-start: 5px; }
.sub { max-width: 900px; font-size: 15px; line-height: 21px; text-align: center; color: var(--subtle); }
.toggle { display: flex; padding: 4px; gap: 4px; background: var(--divider); border-radius: 999px; }
.toggle button { color: var(--subtle); font-weight: 600; font-size: 14px; line-height: 20px; padding: 9px 21.5px; border-radius: inherit; }
.toggle button:hover { color: var(--fg); }
.toggle button[aria-pressed="true"] { color: #fff; background: light-dark(var(--fg), var(--band)); }

.annual { display: flex; flex-direction: column; align-items: flex-start; width: min(100%, 760px); padding: 40px; gap: 20px; }
.annual h3 { font-weight: 800; font-size: 24px; line-height: 34px; }
.annualRow {
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding-block: 20px 40px;
  border-bottom: 1px solid var(--divider);
}
.annualRow strong { display: block; font-size: 18px; line-height: 25px; margin-bottom: 2px; }
.annualRow > p { font-size: 22px; font-weight: 800; line-height: 31px; white-space: nowrap; }

.plans {
  display: grid;
  width: min(100%, 1264px);
  grid-template-columns: 1fr calc(33.333% - 14px) 1fr;
  gap: 24px;
  align-items: start;
}
.plan,
.details { border: 1px solid light-dark(var(--divider), #263449); background: var(--surface); border-radius: 20px; }
.plan {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 88px 32px 32px;
  font-size: 14px;
  line-height: 20px;
}
.hot { padding: 32.5px; border: 2px solid var(--highlight); }
.tag {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 100px;
  color: var(--cta);
  font-size: 12px;
  line-height: 17px;
  font-weight: 700;
}
.badge { padding: 4px 10px; white-space: nowrap; background: var(--highlight); color: var(--on-cta); border-radius: 999px; font-size: 11px; line-height: 15px; }
.name { font-size: 26px; line-height: 36px; font-weight: 800; }
.desc { line-height: inherit; }
.desc, .billed, .note { color: var(--subtle); }
.price { font-size: 34px; line-height: 48px; font-weight: 800; }
.billed { font-size: 13px; line-height: 18px; }
.plan ul { display: grid; list-style: none; gap: 14px; padding-top: 14px; border-top: 1px solid var(--divider); }
.plan li { display: flex; align-items: baseline; gap: 10px; }
.indicator { flex: 0 0 13px; color: var(--highlight); font-weight: 700; }
.off { color: #94a3b8; font-weight: 400; }
.off .indicator { color: light-dark(#94a3b8, #cbd5e1); font-weight: 400; }
.imports { display: inline-flex; gap: 6px; align-items: center; }
.cta {
  display: block;
  width: 100%;
  border: 1px solid var(--line);
  padding: 11px 20px;
  border-radius: 10px;
  color: var(--fg);
  text-align: center;
  text-decoration: none;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
}
.hot .cta { border: 0; background: var(--cta); color: var(--on-cta); }
.cta:hover { border-color: var(--cta); background: var(--mint); color: var(--fg); }
.cta:disabled { border-color: var(--line); background: var(--bg); color: var(--muted); cursor: not-allowed; }
.note { text-align: center; font-size: 12px; line-height: 17px; }

.details { width: min(100%, 1264px); padding: 36px; }
.comparison { display: block; font-size: 13px; line-height: 18px; }
.comparison thead, .comparison tbody { display: block; }
.comparison tr {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 150px 150px 170px;
  gap: 16px;
  align-items: center;
  padding: 12px 4px;
  border-bottom: 1px solid var(--divider);
}
.comparison thead tr { color: var(--subtle); font-size: 11px; line-height: 15px; padding-block: 0; }
.comparison th, .comparison td { text-align: center; min-height: 20px; }
.comparison th:first-child { text-align: left; }
.comparison tbody th { min-height: auto; font-weight: 400; }
.comparison tbody th:has(small) { font-weight: 600; }
.comparison small { display: block; margin-top: 2px; font-size: 12px; line-height: 17px; font-weight: 400; color: var(--subtle); }
.comparison .imports { margin-inline: 5px; vertical-align: text-bottom; gap: 5px; }
.comparison .indicator, .comparison .off { color: inherit; font-weight: inherit; }
.faqTitle { font-size: 22px; line-height: 31px; margin-top: 20px; }
.faqItem { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--divider); }
.faqQuestion { font-size: 16px; line-height: 22px; font-weight: 600; cursor: pointer; display: flex; gap: 12px; align-items: center; list-style: none; }
.faqQuestion::-webkit-details-marker { display: none; }
.faqQuestion:hover { color: var(--cta); }
.faqMarker { display: inline-flex; flex: 0 0 20px; justify-content: center; margin-left: auto; color: var(--subtle); }
.faqItem[open] .faqMarker { transform: rotate(180deg); }
.faqAnswer { color: var(--subtle); font-size: 14px; line-height: 20px; margin-top: 20px; }
@media (min-width: 801px) {
  .faqItem:not([name])[open]:not(:hover):not(:focus-within) .faqMarker { visibility: hidden; }
}
@media (max-width: 1200px) {
  .pricing { padding-inline: 32px; }
  .plans { gap: 16px; grid-template-columns: repeat(3, 1fr); }
  .plan { padding-inline: 20px; }
}
@media (max-width: 980px) {
  .pricing { padding: 48px 24px; gap: 20px; align-items: start; }
  .pricing h2 { text-align: left; font-size: 26px; line-height: 36px; }
  .pricing h2 span { color: inherit; margin-inline-start: 0; }
  .sub { display: none; }
  .toggle button { padding: 8px 17.5px; font-size: 13px; line-height: 18px; }
  .annual { padding: 0; }
  .annualRow { padding-block: 0 20px; flex-wrap: wrap; gap: 8px; }
  .plans { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .plan { padding: 24px; gap: 10px; font-size: 13px; line-height: 18px; border-radius: 16px; }
  .hot { padding: 24.5px; }
  .tag { align-items: start; font-size: 11px; line-height: 15px; }
  .name { font-size: 22px; line-height: 31px; }
  .price { font-size: 28px; line-height: 39px; }
  .billed { font-size: 12px; line-height: 17px; }
  .plan ul { gap: 10px; border: 0; padding: 0; }
  .plan li { gap: 8px; }
  .indicator { flex-basis: 12px; }
  .note { font-size: 11px; line-height: 15px; }
  .details { padding: 20px; }
  .comparison tr { grid-template-columns: 1fr repeat(3, 100px); gap: 8px; }
}
@media (max-width: 800px) {
  .comparison tr { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px 8px; padding-inline: 0; align-items: start; }
  .comparison th, .comparison td { min-height: 0; text-align: left; }
  .comparison th:first-child { grid-column: 1 / -1; }
  .comparison thead tr { row-gap: 12px; line-height: 13px; }
  .comparison tbody tr { line-height: 16px; }
  .comparison td { font-size: 12px; }
  .comparison small { margin-top: 6px; line-height: 15px; }
  .faqTitle { font-size: 20px; line-height: 24px; }
  .faqItem { margin: 0; padding-block: 16px; border-top: 0; }
  .faqItem + .faqItem { border-top: 1px solid var(--divider); }
  .faqQuestion { font-size: 15px; line-height: 20px; }
  .faqItem:not([name]) .faqQuestion { align-items: start; }
  .faqAnswer { margin-top: 8px; }
}
@media (max-width: 480px) {
  .annualRow { flex-direction: column; align-items: start; }
}
@media (max-width: 365px) {
  .pricing { padding-inline: 16px; }
  .plan, .details { padding-inline: 16px; }
  .cta { padding-inline: 8px; }
}
</style>
