<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useFetch } from '#imports'
import { formatPrice, planFeatureLines } from '#shared/saas/plans'
import { annualDiscountPercent, mergePlanPrices } from '#shared/saas/pricing'

// Section prix unique (home + page abonnements) : cartes fusionnées avec
// l'ancien comparatif détaillé (demande Nicolas 2026-12-18) — une seule
// source de vérité, prix Stripe sélectionnés et plafonds/droits réels lus
// via /api/pricing (base propriétaire, ADR-0031/0033), repli valeurs
// proposées si l'API est absente. Connecté, le bouton du plan en cours
// est désactivé (« Plan actuel ») et l'essai n'est promis qu'aux comptes
// éligibles (essai unique, décidé côté serveur dans la session).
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
const copy: Record<string, { tag: string, desc: string }> = {
  decouverte: { tag: 'Découverte', desc: 'Pour découvrir l’éditeur et faire vos premiers montages.' },
  maker: { tag: 'Maker — le plus choisi', desc: 'Pour créer sans limite et retrouver vos projets partout.' },
  classe_pro: { tag: 'Classe & Pro', desc: 'Pour enseigner et travailler à plusieurs, élèves inclus.' },
}
const cards = computed(() => pricing.value.map((plan) => {
  const lines = planFeatureLines(plan)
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
    plan, ...copy[plan.code]!, hot: plan.code === 'maker', isCurrent,
    feats: lines.included, off: lines.excluded, cta, note, href,
    perMonth: plan.priceMonthlyCents === 0 ? 0 : period.value === 'mensuel' ? plan.priceMonthlyCents : Math.round(plan.priceYearlyCents / 12),
    billed: plan.priceMonthlyCents === 0 ? 'Gratuit pour toujours'
      : period.value === 'mensuel' ? `Facturé ${formatPrice(plan.priceMonthlyCents)} TTC chaque mois`
        : `Soit ${formatPrice(plan.priceYearlyCents)} TTC facturés une fois par an`,
  }
}))
const faq = computed(() => [
  ['Puis-je annuler quand je veux ?', 'Oui, en un clic depuis « Mon abonnement », sans justification. Vous gardez l’accès payant jusqu’à la fin de la période déjà réglée, puis votre compte repasse en Découverte. Vos projets restent exportables en .ino.'],
  trialDays.value > 0
    ? [`Comment fonctionne l’essai de ${trialLabel.value} ?`,
      connected.value && !trialOffered.value && !isOwner.value
        ? 'L’essai gratuit est unique par compte et vous l’avez déjà utilisé : un changement de plan payant ou un retour après annulation ne le redonne pas. Les offres payantes restent sans engagement.'
        : `Vous activez Maker ou Classe & Pro sans carte bancaire, une seule fois par compte : après un essai, changer de plan payant ou revenir après annulation ne redonne pas d’essai. À la fin des ${trialLabel.value}, rien n’est prélevé sans votre accord : vous choisissez de vous abonner ou vous continuez gratuitement en Découverte.`]
    : ['Y a-t-il un essai gratuit ?', 'Aucun essai n’est proposé actuellement : Découverte reste gratuit sans limite de durée, et les offres payantes sont sans engagement.'],
  ['Puis-je changer de plan ou de période ?', 'Oui, à tout moment depuis « Mon abonnement » : le changement est immédiat, dans les deux sens, sur le même abonnement (jamais de second abonnement). Stripe applique un prorata : un passage à l’offre supérieure est facturé tout de suite pour le reste de la période, un passage à l’offre inférieure est crédité sur vos prochaines factures. Aucun nouvel essai n’est accordé ; pendant un essai en cours, sa date de fin ne change pas et rien n’est prélevé avant.'],
  ['Et si je suis enseignant, mes élèves paient-ils ?', 'Non. Avec Classe & Pro, vos élèves rejoignent votre espace classe avec un code de classe, sans abonnement élève ni carte.'],
  ['Les prix incluent-ils la TVA ?', 'Oui, tous les prix affichés sont TTC. La facture détaillée HT / TVA / TTC est disponible dans votre espace.'],
] as const)
const comparisonRows = [
  { label: 'Éditeur par blocs', values: ['✓', '✓', '✓'] },
  { label: 'Compilation et téléversement USB', values: ['✓', '✓', '✓'] },
  { label: 'Projets', values: ['3 projets cloud', 'Illimités', 'Illimités'] },
  { label: 'Historique de versions', values: ['5 versions', 'Illimité', 'Illimité'] },
  { label: 'Import .ino/.hex et partage par lien', values: ['—', '✓', '✓'] },
  { label: 'Espaces classe et sièges élèves', values: ['—', '—', 'Selon les sièges du plan'] },
  { label: 'Support', values: ['Communauté', 'Prioritaire', 'Prioritaire'] },
]
</script>

<template>
  <section id="tarifs" :class="$style.pricing" aria-labelledby="pricing-title">
    <h2 id="pricing-title">Commencez gratuitement, <span :class="$style.accent">évoluez quand vous voulez</span></h2>
    <p :class="$style.sub">L’éditeur, le simulateur, la compilation et le téléversement restent gratuits. L’abonnement ajoute le cloud : projets illimités et synchronisés, historique de versions, partage et espaces classe. Prix TTC, sans engagement<template v-if="trialOffered">, essai de {{ trialLabel }} sans carte, une seule fois par compte</template>.</p>
    <div :class="$style.toggle" role="group" aria-label="Période de facturation">
      <button type="button" :aria-pressed="period === 'mensuel'" @click="period = 'mensuel'">Mensuel</button>
      <button type="button" :aria-pressed="period === 'annuel'" @click="period = 'annuel'">Annuel <span v-if="annualDiscount > 0" :class="$style.save">−{{ annualDiscount }} %</span></button>
    </div>
    <div :class="$style.plans">
      <article v-for="card in cards" :key="card.plan.code" :class="[$style.plan, card.hot && $style.hot]">
        <span v-if="card.hot" :class="$style.badge">Le plus choisi</span>
        <p :class="$style.tag">{{ card.tag }}</p>
        <p :class="$style.name">{{ card.plan.name }}</p>
        <p :class="$style.desc">{{ card.desc }}</p>
        <p :class="$style.price">{{ formatPrice(card.perMonth) }} <small>/ mois TTC</small></p>
        <p :class="$style.billed">{{ card.billed }}</p>
        <ul>
          <li v-for="feat in card.feats" :key="feat"><span v-if="feat.startsWith('Import')" :class="$style.fmtIcons" aria-hidden="true"><span :class="$style.fmtIno">∞</span><span :class="$style.fmtHex">hex</span></span>{{ feat }}</li>
          <li v-for="feat in card.off" :key="feat" :class="$style.off"><span v-if="feat.startsWith('Import')" :class="$style.fmtIcons" aria-hidden="true"><span :class="$style.fmtIno">∞</span><span :class="$style.fmtHex">hex</span></span>{{ feat }}</li>
        </ul>
        <button v-if="!card.href" type="button" :class="[$style.cta, $style.ctaDisabled]" disabled aria-disabled="true">{{ card.cta }}</button>
        <NuxtLink v-else :class="$style.cta" :to="card.href">{{ card.cta }}</NuxtLink>
        <p :class="$style.note">{{ card.note }}</p>
      </article>
    </div>
    <div :class="$style.comparison">
<h3 :class="$style.comparisonTitle">Comparatif détaillé</h3>
<div :class="$style.comparisonHead"><span>Critère</span><span>Découverte</span><span>Maker</span><span>Classe &amp; Pro</span></div>
<div v-for="row in comparisonRows" :key="row.label" :class="$style.comparisonRow">
<span :class="$style.comparisonLabel">{{ row.label }}</span>
<span v-for="(value, index) in row.values" :key="index" :data-plan="['Découverte', 'Maker', 'Classe &amp; Pro'][index]">{{ value }}</span>
</div></div>
<h3 :class="$style.faqTitle">Questions sur les prix</h3>
    <!-- Accordéon natif : même attribut name = un seul bloc ouvert à la fois. -->
    <div :class="$style.faq">
      <details open v-for="[q, a] in faq" :key="q" :class="$style.faqItem">
        <summary :class="$style.faqQuestion">
          <span :class="$style.faqQuestionText">{{ q }}</span>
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
.pricing { padding: clamp(28px, 4vw, 52px) 0 8px; scroll-margin-top: 18px; }
.pricing h2 { font-size: clamp(1.7rem, 3.2vw, 3.15rem); line-height: 1.02; letter-spacing: -.052em; }
.accent { color: var(--accent); }
.sub { color: var(--muted); font-size: 1.05rem; line-height: 1.5; margin: 14px 0 22px; max-width: 62ch; }
.toggle { display: inline-flex; background: var(--surface); border:none; border-radius: 9px; padding: 4px; gap: 4px; margin-bottom: 24px; }
.toggle button { padding: 9px 20px; border-radius: 6px; font-weight: 700; color: var(--muted); font-size: 15px; min-height: 44px; }
.toggle button[aria-pressed="true"] { background: var(--cta); color: var(--on-cta); }
.save { color: var(--accent); font-weight: 800; }
.toggle button[aria-pressed="true"] .save { color: inherit; }
.plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; align-items: stretch; }
.plan { background: var(--surface); border:none; border-radius: 18px; padding: 28px; display: flex; flex-direction: column; position: relative; color: var(--fg); }
.hot { border:none; }
.badge { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); background: var(--badge); color: var(--badge-text); font-weight: 800; font-size: 13px; padding: 5px 14px; border-radius: 999px; white-space: nowrap; }
.tag { color: var(--accent); font-size: 13.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.name { font-size: 24px; font-weight: 800; margin-top: 4px; }
.desc { color: var(--muted); font-size: 15px; margin-top: 6px; min-height: 45px; }
.price { font-size: 46px; font-weight: 800; margin: 14px 0 2px; line-height: 1; }
.price small { font-size: 17px; color: var(--muted); font-weight: 600; }
.billed { color: var(--muted); font-size: 14px; min-height: 21px; }
.plan ul { list-style: none; margin: 18px 0 24px; flex: 1; }
.plan li { padding: 8px 0 8px 24px; border:none; color: var(--muted); font-size: 15.5px; position: relative; }
.plan li::before { content: "✓"; position: absolute; left: 2px; color: var(--accent); font-weight: 800; }
.plan li.off { opacity: .55; }
.plan li.off::before { content: "—"; color: var(--muted); }
.cta { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; padding: 10px 14px; border-radius: 8px; background: var(--cta); color: var(--on-cta); font-weight: 750; font-size: .95rem; text-decoration: none; text-align: center; }
.cta:hover { filter: brightness(.92); }
.ctaDisabled { background: var(--surface); color: var(--muted); border:none; cursor: not-allowed; }
.ctaDisabled:hover { filter: none; }
.note { text-align: center; color: var(--muted); font-size: 13.5px; margin-top: 12px; }
.faqTitle { font-size: clamp(1.4rem, 2.4vw, 2rem); letter-spacing: -.04em; margin: 40px 0 16px; }
/* align-items:start : chaque bloc garde sa hauteur naturelle, aucun
   étirement à la hauteur du voisin de rangée. */
.faq { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
.faqItem { background: var(--surface); border:none; border-radius: 12px; padding: 18px 20px; color: var(--fg); }
.faqQuestion { font-weight: 750; cursor: pointer; min-height: 44px; display: flex; align-items: center; gap: 16px; list-style: none; }
.faqQuestion::-webkit-details-marker { display: none; }
.faqQuestionText { flex: 1; min-width: 0; }
/* Marker à droite, centré verticalement sur la question, même multi-lignes. */
.faqMarker { flex: none; margin-left: auto; align-self: center; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border:none; border-radius: 999px; color: var(--accent); transition: transform .2s ease; }
.faqItem[open] .faqMarker { transform: rotate(180deg); }
.faqAnswer { color: var(--muted); line-height: 1.55; margin-top: 8px; }
@media (max-width: 980px) { .plans { grid-template-columns: 1fr; } }
@media (max-width: 880px) { .faq { grid-template-columns: 1fr; } }
.fmtIcons{display:inline-flex;gap:4px;align-items:center;margin-right:6px;vertical-align:middle}.fmtIno{color:var(--abs-teal,#14b8a6);font-weight:700}.fmtHex{font-family:var(--abs-font-code,monospace);font-size:10px;border:none;border-radius:4px;padding:0 3px}.off .fmtIcons{opacity:.45}.section{text-align:center}.toggle{background:var(--abs-night);border:none;color:#fff}.cards{text-align:left}.card>p:first-of-type{display:none}.faqGrid{grid-template-columns:1fr;gap:0;background:var(--abs-surface);border:none;border-radius:16px;padding:8px 24px;text-align:left}.faqItem{border:none;border:none;border-radius:0;padding:18px 0}.faqItem:last-child{border:none;gap:0;background:var(--abs-surface);border:none;border-radius:16px;padding:8px 24px;text-align:left}.faqTitle{text-align:center}.comparison{box-sizing:border-box;min-width:0;max-width:1180px;margin:56px auto 0;padding:28px;background:var(--abs-surface);border:none;border-radius:20px}.comparison{text-align:left}.comparisonTitle{margin:0 0 18px;font-size:1.5rem}.comparisonHead,.comparisonRow{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:16px;padding:14px 0;border:none;align-items:center}.comparisonHead{font-weight:700;border:none;overflow-wrap:anywhere}@media(max-width:760px){.comparison{padding:20px}.comparisonHead{display:none}.comparisonRow{grid-template-columns:1fr 1fr 1fr}.comparisonLabel{grid-column:1/-1}.comparisonRow span[data-plan]::before{content:attr(data-plan);display:block;font-size:.72rem;font-weight:700;text-transform:uppercase;color:var(--abs-muted);margin-bottom:4px}}
.plans{max-width:1080px;margin-inline:auto;gap:24px}.card{padding:28px}.comparison{max-width:1080px}
.pricing{text-align:center}.faq{grid-template-columns:1fr}.planTag{display:none}.plan .tag{display:none}.pricing{background:var(--abs-bg);padding:72px 64px 72px 112px;gap:32px;width:100vw;margin-inline:calc(50% - 50vw)}.pricing h2{font-size:34px}.toggle{padding:4px;gap:4px;border-radius:999px}.toggle button{padding:9px 22px;border-radius:999px}.plans{gap:24px;max-width:1264px}.plan{padding:88px 32px 32px;gap:14px;border:1px solid #e2e8f0;border-radius:20px}.plan.hot{border:2.5px solid #14b8a6;padding:32px}.plan .tag{display:inline-flex;background:#14b8a6;padding:4px 10px;border-radius:999px}.features{gap:10px;font-size:14px;line-height:1.4}.cta{padding:11px 20px;border-radius:10px;border:1px solid #cbd5e1}.comparison{max-width:1264px}@media(max-width:760px){.pricing{padding:48px 24px;gap:20px}.toggle button{padding:8px 18px}.plan{padding:24px;border-radius:16px;gap:10px}.features{font-size:13px;gap:8px}}.pricing{width:auto;margin-inline:0}@media(max-width:1100px){.pricing{padding:56px 24px}}.pricing{padding:72px 64px 72px 96px}.plans,.comparison{max-width:1248px}@media(max-width:1100px){.pricing{padding:56px 24px}}.comparison{overflow:hidden}.comparisonLabel{min-width:0;overflow-wrap:anywhere}@media(max-width:1100px){.comparison{font-size:13px}}.comparisonRow,.comparisonHead{grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr))}.comparison{display:block;width:100%;max-width:1248px}.comparisonRow,.comparisonHead{width:100%;box-sizing:border-box}.comparisonLabel{word-break:break-all}.comparison{min-width:0;table-layout:fixed}.comparison *{min-width:0}.comparison{width:min(1248px,100%);margin-inline:auto;align-self:center}.comparisonLabel,.comparisonValue{white-space:normal}.pricing{overflow:hidden}@media(max-width:1100px){.comparisonRow,.comparisonHead{grid-template-columns:minmax(0,1.2fr) repeat(3,minmax(0,1fr));gap:8px;padding:12px 0}}.plans,.comparison{max-width:1080px;width:min(1080px,100%)}</style>
