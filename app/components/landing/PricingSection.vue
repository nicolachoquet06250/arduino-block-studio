<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useFetch, useRoute } from '#imports'
import { formatPrice, planCardLines } from '#shared/saas/plans'
import { annualDiscountPercent, mergePlanPrices, type PublicPlanPrice } from '#shared/saas/pricing'

// Les cartes et le comparatif de la home et des abonnements utilisent
// la même source de vérité, prix Stripe et plafonds/droits réels lus
// via /api/pricing (base propriétaire, ADR-0031/0033), repli valeurs
// proposées si l'API est absente. Connecté, le bouton du plan en cours
// est désactivé (« Plan actuel ») et l'essai n'est promis qu'aux comptes
// éligibles (essai unique, décidé côté serveur dans la session).
const route = useRoute()
const standalone = computed(() => route.path.replace(/\/$/, '') === '/abonnements')
const { data: pricingData } = useFetch<any>('/api/pricing', { default: () => null })
const pricing = computed(() => mergePlanPrices(pricingData.value?.plans).plans)
const trialDays = computed(() => Number.isInteger(pricingData.value?.trialDays) ? pricingData.value.trialDays : 14)
const session = ref<any>(null)
onMounted(async () => {
  try { session.value = await $fetch('/api/auth/session') } catch { session.value = null }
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
const trialOffered = computed(() => trialDays.value > 0
  && (!connected.value || (!isOwner.value && session.value?.trial?.eligible !== false)))
const trialLabel = computed(() => `${trialDays.value} jours`)
const annualDiscount = computed(() => {
  const maker = pricing.value.find(p => p.code === 'maker')!
  return annualDiscountPercent(maker.priceMonthlyCents, maker.priceYearlyCents)
})
const period = ref<'mensuel' | 'annuel'>('mensuel')
const descriptions = {
  decouverte: 'Pour découvrir l’éditeur et faire vos premiers montages.',
  maker: 'Pour créer sans limite et retrouver vos projets partout.',
  classe_pro: 'Pour enseigner et travailler à plusieurs, élèves inclus.',
}
const cards = computed(() => pricing.value.map((plan) => {
  const lines = planCardLines(plan)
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
      ? `${trialLabel.value} d’essai, puis abonnement payant`
      : connected.value && trialDays.value > 0
        ? 'Essai unique déjà utilisé · sans engagement · annulation en 1 clic'
        : 'Sans engagement · annulation en 1 clic'
    href = connected.value
      ? `/dashboard/abonnement?plan=${plan.code}&periode=${period.value}`
      : `/inscription?plan=${plan.code}&periode=${period.value}`
  }
  return {
    plan, desc: descriptions[plan.code], hot: plan.code === 'maker', cta, note, href,
    features: [...lines.included, ...lines.excluded].map(label => ({
      label, included: lines.included.includes(label), parts: label.split('.ino et .hex'),
    })),
    perMonth: plan.priceMonthlyCents === 0 ? 0 : period.value === 'mensuel' ? plan.priceMonthlyCents : Math.round(plan.priceYearlyCents / 12),
    billed: plan.priceMonthlyCents === 0 ? 'Gratuit pour toujours'
      : period.value === 'mensuel' ? `Facturé ${formatPrice(plan.priceMonthlyCents)} TTC chaque mois`
        : `Soit ${formatPrice(plan.priceYearlyCents)} TTC facturés une fois par an`,
  }
}))
const faq = computed(() => [
  ['Puis-je annuler quand je veux ?', 'Oui, dans « Mon abonnement ». À l’échéance, vous gardez l’export .ino en Découverte. Changer de plan ou de période ajuste le même abonnement au prorata, par débit immédiat ou avoir sur facture.'],
  trialDays.value > 0
    ? [`Comment fonctionne l’essai de ${trialLabel.value} ?`,
      connected.value && !trialOffered.value && !isOwner.value
        ? 'Vous avez déjà activé votre essai unique. Un changement de plan conserve sa date de fin, sans prélèvement avant cette date. Une réinscription ne donne pas de nouvel essai.'
        : `Un seul essai par compte pour Maker ou Classe & Pro. Stripe peut demander une carte. Annulez avant la fin des ${trialLabel.value} pour éviter la facturation.`]
    : ['Y a-t-il un essai gratuit ?', 'Aucun essai n’est proposé actuellement. Découverte reste gratuit sans limite de durée.'],
  ['Et si je suis enseignant, mes élèves paient-ils ?', 'Non. Avec Classe & Pro, vous créez une session et donnez un code temporaire à vos élèves. Ils la rejoignent depuis leur compte Découverte, sans abonnement payant ni carte bancaire.'],
  ['Les prix incluent-ils la TVA ?', 'Oui, tous les prix affichés sont TTC. Dans votre espace, vous pouvez télécharger la facture détaillant le montant hors taxes, la TVA et le total TTC.'],
] as const)
type ComparisonRow = {
  label: string
  detail?: string
  formats?: boolean
  value: (plan: PublicPlanPrice) => string
}
const comparisonRows: ComparisonRow[] = [
  { label: 'Éditeur par blocs, simulateur, câblage', value: () => '✓' },
  { label: 'Compilation + téléversement USB', value: () => '✓' },
  {
    label: 'Projets', detail: 'stockage cloud synchronisé',
    value: p => p.maxCloudProjects == null ? 'Illimités' : String(p.maxCloudProjects),
  },
  {
    label: 'Historique de versions',
    value: p => p.maxHistoryVersions == null ? 'Illimité' : String(p.maxHistoryVersions),
  },
  {
    label: 'Import', formats: true,
    value: (p) => {
      const canImport = p.code !== 'decouverte'
      if (canImport && p.sharingEnabled) return '✓'
      if (canImport) return 'Import seul'
      return p.sharingEnabled ? 'Partage seul' : '—'
    },
  },
  { label: 'Espaces classe et sièges élèves', value: p => p.classesEnabled ? '✓' : '—' },
  { label: 'Support', value: p => p.prioritySupport ? 'Prioritaire' : 'Communauté' },
]
</script>

<template>
  <section id="tarifs" :class="$style.pricing" aria-labelledby="pricing-title">
    <component :is="standalone ? 'h1' : 'h2'" id="pricing-title" :class="$style.title">
      Commencez gratuitement, <span :class="$style.accent">évoluez quand vous voulez</span>
    </component>
    <p :class="$style.sub">L’éditeur, le simulateur, la compilation et le téléversement restent gratuits. L’abonnement ajoute le cloud : projets illimités et synchronisés, historique de versions, partage et espaces classe. Prix TTC, sans engagement<template v-if="trialOffered">, essai gratuit de {{ trialLabel }}</template>.</p>
    <div :class="$style.toggle" role="group" aria-label="Période de facturation">
      <button type="button" :aria-pressed="period === 'mensuel'" @click="period = 'mensuel'">Mensuel</button>
      <button type="button" :aria-pressed="period === 'annuel'" @click="period = 'annuel'">Annuel <span v-if="annualDiscount > 0">−{{ annualDiscount }} %</span></button>
    </div>

    <svg aria-hidden="true" width="0" height="0" :class="$style.definitions">
      <symbol id="tarifs-formats" viewBox="0 0 36 16">
        <path d="M1 3h3c6 0 4 10 10 10h1M1 13h3q2 0 3-2.5M10 5.5Q11 3 14 3h1M2 8h4m5 0h4m-2-2v4"
          fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        <path d="M23 3h5v10h-5zM31 9l4 4m0-4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" />
      </symbol>
    </svg>
    <div :class="$style.plans">
      <article v-for="card in cards" :key="card.plan.code" :class="[$style.plan, card.hot && $style.hot]" :aria-labelledby="`offer-${card.plan.code}`">
        <div :class="$style.planHeader">
          <span :class="$style.tag" aria-hidden="true">{{ card.plan.name }}<template v-if="card.hot"> — le plus choisi</template></span>
          <span v-if="card.hot" :class="$style.badge">Le plus choisi</span>
        </div>
        <component :is="standalone ? 'h2' : 'h3'" :id="`offer-${card.plan.code}`" :class="$style.name">{{ card.plan.name }}</component>
        <p :class="$style.desc">{{ card.desc }}</p>
        <p :class="$style.price">{{ formatPrice(card.perMonth) }} / mois</p>
        <p :class="$style.billed">{{ card.billed }}</p>
        <ul>
          <li v-for="feature in card.features" :key="feature.label" :class="{ [$style.off]: !feature.included }">
            <span v-if="!feature.included" :class="$style.srOnly">Non inclus — </span>
            {{ feature.parts[0] }}<template v-if="feature.parts.length > 1">
              <svg :class="$style.fmtIcons" role="img" aria-label=".ino et .hex"><title>.ino et .hex</title><use href="#tarifs-formats" /></svg>{{ feature.parts[1] }}
            </template>
          </li>
        </ul>
        <button v-if="!card.href" type="button" :class="$style.cta" disabled>{{ card.cta }}</button>
        <NuxtLink v-else :class="$style.cta" :to="card.href">{{ card.cta }}</NuxtLink>
        <p :class="$style.note">{{ card.note }}</p>
      </article>
    </div>

    <div :class="$style.details">
      <table :class="$style.comparison" aria-label="Comparatif des offres">
        <thead>
          <tr>
            <th scope="col">Comparatif détaillé</th>
            <th v-for="plan in pricing" :key="plan.code" scope="col">{{ plan.name }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in comparisonRows" :key="row.label">
            <th scope="row">
              <template v-if="row.detail"><strong>{{ row.label }}</strong><small>{{ row.detail }}</small></template>
              <template v-else>{{ row.label }}</template>
              <template v-if="row.formats">
                <svg :class="$style.fmtIcons" role="img" aria-label=".ino et .hex"><title>.ino et .hex</title><use href="#tarifs-formats" /></svg>, partage par lien
              </template>
            </th>
            <td v-for="plan in pricing" :key="plan.code">{{ row.value(plan) }}</td>
          </tr>
        </tbody>
      </table>
      <component :is="standalone ? 'h2' : 'h3'" :class="$style.faqTitle">Questions sur les prix</component>
      <div :class="$style.faq">
        <details v-for="[q, a] in faq" :key="q" :open="!standalone" :name="standalone ? 'faq-prix' : undefined">
          <summary>
            <span>{{ q }}</span>
            <span :class="$style.faqMarker" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </span>
          </summary>
          <p>{{ a }}</p>
        </details>
      </div>
    </div>
  </section>
</template>

<style module>
.pricing {
  display: grid;
  gap: 32px;
  max-width: 1264px;
  margin-inline: auto;
  padding-block: 72px;
  scroll-margin-top: 18px;
  color: var(--abs-text);
  overflow-wrap: anywhere;
}
.title {
  text-align: center;
  font-size: clamp(26px, 3vw, 34px);
  font-weight: 800;
  line-height: 1.4;
  letter-spacing: normal;
}
.accent { color: var(--abs-brand); }
.sub {
  max-width: 900px;
  margin: 0 auto;
  text-align: center;
  color: var(--abs-muted);
  font-size: 15px;
  line-height: 1.4;
}
.toggle {
  display: flex;
  justify-self: center;
  padding: 4px;
  gap: 4px;
  background: light-dark(var(--abs-line), #1b2740);
  border-radius: 999px;
}
.toggle button {
  position: relative;
  padding: 10px 22px;
  color: var(--abs-muted);
  border-radius: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 18px;
}
/* La surface interactive dépasse la pastille visible sur l’axe vertical. */
.toggle button::before { content: ''; position: absolute; inset: -5px 0; }
.toggle button:hover { color: var(--abs-text); }
.toggle button[aria-pressed="true"] { background: light-dark(var(--abs-slate), #0b1220); color: white; }

.plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; align-items: start; }
.plan {
  display: grid;
  gap: 14px;
  padding: clamp(20px, 2.25vw, 32px);
  border: 1px solid var(--abs-line);
  border-radius: 20px;
  background: var(--abs-surface);
  font-size: 14px;
  line-height: 20px;
}
.hot { border: 2px solid var(--abs-teal); }
.planHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-height: 100px;
  margin-top: 56px;
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
}
.tag { color: light-dark(var(--abs-brand-strong), var(--abs-brand)); }
.hot .planHeader { margin-top: 0; }
.badge {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--abs-teal);
  color: var(--abs-slate);
  font-weight: 700;
  font-size: 11px;
  line-height: 15px;
}
.name { font-size: 26px; font-weight: 800; line-height: 36px; letter-spacing: normal; }
.plan p { margin: 0; }
.desc { line-height: inherit; }
.desc, .billed, .note { color: var(--abs-muted); }
.price { font-size: 34px; font-weight: 800; line-height: 48px; }
.billed { font-size: 13px; line-height: 18px; }
.plan ul { display: grid; gap: 14px; padding-top: 14px; border-top: 1px solid var(--abs-line); list-style: none; }
.plan li { position: relative; padding-inline-start: 23px; }
.plan li::before {
  content: "✓";
  position: absolute;
  left: 0;
  width: 14px;
  text-align: center;
  color: var(--abs-teal);
  font-weight: 800;
}
.plan li.off { color: var(--abs-muted); }
.plan li.off::before { content: "—"; color: currentColor; font-weight: 400; }
.definitions { position: absolute; }
.srOnly { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
.fmtIcons { display: inline-block; vertical-align: middle; width: 36px; height: 16px; margin-inline-start: 4px; color: var(--abs-accent); }
.off .fmtIcons { opacity: .45; }
.cta {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 10px;
  border: 1px solid light-dark(#cbd5e1, #334155);
  border-radius: 10px;
  text-align: center;
  text-decoration: none;
  color: var(--abs-text);
  font-weight: 600;
}
.hot a.cta { color: var(--abs-on-accent); background: var(--abs-brand-strong) padding-box; border-color: transparent; }
a.cta:hover { background: var(--abs-surface-2); border-color: var(--abs-accent); }
.hot a.cta:hover { background: var(--abs-accent-soft); color: var(--abs-surface); }
.cta:disabled { color: var(--abs-muted); border-color: var(--abs-line); cursor: not-allowed; }
.note { text-align: center; font-size: 12px; line-height: 16px; }

.details {
  padding: 36px;
  border: 1px solid var(--abs-line);
  border-radius: 20px;
  background: var(--abs-surface);
}
.comparison { width: 100%; font-size: 13px; line-height: 18px; }
.comparison td, .comparison th { padding: 13px 4px; text-align: center; width: 15%; }
.comparison th:first-child { width: 55%; text-align: start; }
.comparison thead th { padding-block: 0 6px; font-size: 11px; line-height: 14px; }
.comparison tbody th { color: var(--abs-text); font-weight: 400; }
.comparison strong { font-weight: 600; }
.comparison small { display: block; color: var(--abs-muted); font-size: 12px; }
.faqTitle { margin: 20px 0; font-size: 22px; line-height: 1.4; letter-spacing: normal; }
.faq details { display: block; border-top: 1px solid var(--abs-line); }
.faq summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding-block: 20px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  list-style: none;
}
.faq summary::-webkit-details-marker { display: none; }
.faqMarker { color: var(--abs-muted); }
.faq details[open] .faqMarker { transform: rotate(180deg); }
.faq p { color: var(--abs-muted); font-size: 14px; line-height: 20px; margin-bottom: 20px; }
.faq details:last-child[open] p { margin-bottom: 0; }

@media (min-width: 1280px) {
  .pricing { position: relative; left: 24px; }
}
@media (max-width: 980px) {
  .plans { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .plan { gap: 10px; padding: 24px; font-size: 13px; line-height: 18px; border-radius: 16px; }
  .planHeader, .hot .planHeader { align-items: start; margin-top: 0; font-size: 11px; }
  .name { font-size: 22px; line-height: 31px; }
  .price { font-size: 28px; line-height: 39px; }
  .billed { font-size: 12px; line-height: 16px; }
  .plan ul { gap: 10px; padding: 0; border-top: 0; }
  .plan li { padding-inline-start: 20px; }
  .cta { font-size: 14px; }
  .note { font-size: 11px; line-height: 15px; }
}
@media (max-width: 760px) {
  .pricing { gap: 20px; padding-block: 48px; }
  .title { text-align: start; }
  .accent { color: inherit; }
  .sub { display: none; }
  .toggle { justify-self: start; }
  .toggle button { padding: 8px 18px; font-size: 13px; }
  .details { padding: 20px 20px 32px; }
  .comparison { display: block; }
  .comparison thead, .comparison tbody { display: block; }
  .comparison tr {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 8px;
    row-gap: 4px;
    padding-block: 11px;
    border-bottom: 1px solid var(--abs-line);
  }
  .comparison thead tr { padding-block: 0; row-gap: 10px; }
  .comparison thead th { padding: 0; }
  .comparison td, .comparison th, .comparison th:first-child {
    width: auto;
    padding: 0;
    border: 0;
    text-align: start;
  }
  .comparison th:first-child { grid-column: 1 / -1; }
  .comparison td { font-size: 12px; }
  .comparison small { margin-top: 4px; }
  .faqTitle { margin: 18px 0 0; font-size: 20px; }
  .faq details:first-child { border-top: 0; }
  .faq summary { padding-block: 16px 8px; line-height: 20px; font-size: 15px; }
  .faq details:not([open]) summary { padding-bottom: 16px; }
  .faq p { margin-bottom: 16px; }
}
@media (max-width: 360px) {
  .plan { padding: 18px; }
  .details { padding: 14px; }
}
</style>
