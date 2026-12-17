<script setup lang="ts">
import { computed, ref } from 'vue'
import { useFetch } from '#imports'
import { formatPrice } from '#shared/saas/plans'
import { annualDiscountPercent, mergePlanPrices } from '#shared/saas/pricing'

// Section prix (home + page abonnements) : prix TTC et jours d'essai
// paramétrés par le propriétaire dans l'administration (ADR-0031), lus
// via /api/pricing en SSR ; repli valeurs proposées si l'API est absente
// (build statique, base non configurée).
const { data: pricingData } = useFetch<any>('/api/pricing', { default: () => null })
const pricing = computed(() => mergePlanPrices(pricingData.value?.plans).plans)
const trialDays = computed(() => Number.isInteger(pricingData.value?.trialDays) ? pricingData.value.trialDays : 14)
const trialLabel = computed(() => trialDays.value > 0 ? `${trialDays.value} jours` : 'sans essai')
const annualDiscount = computed(() => {
  const maker = pricing.value.find(p => p.code === 'maker')!
  return annualDiscountPercent(maker.priceMonthlyCents, maker.priceYearlyCents)
})
const period = ref<'mensuel' | 'annuel'>('mensuel')
const copy = computed<Record<string, { tag: string, desc: string, feats: string[], off: string[], cta: string, note: string }>>(() => ({
  decouverte: {
    tag: 'Découverte', desc: 'Pour découvrir l’éditeur et faire vos premiers montages.',
    feats: ['Éditeur par blocs complet (70+ blocs)', 'Simulateur pédagogique', 'Compilation + téléversement USB', '5 projets, en local', 'Éditeur de câblage'],
    off: ['Sauvegarde cloud et synchronisation', 'Import .ino et .hex', 'Espaces classe'],
    cta: 'Commencer gratuitement', note: 'Sans carte bancaire, sans limite de durée',
  },
  maker: {
    tag: 'Maker — le plus choisi', desc: 'Pour créer sans limite et retrouver vos projets partout.',
    feats: ['Tout Découverte', 'Projets illimités + sauvegarde cloud', 'Historique de versions (90 jours)', 'Import .ino et .hex', 'Partage par lien', 'Moniteur série et traceur avancés', 'Support par email'],
    off: [], cta: trialDays.value > 0 ? `Essayer ${trialLabel.value} gratuitement` : 'Passer à Maker', note: trialDays.value > 0 ? `${trialLabel.value} d’essai, sans carte · annulation en 1 clic` : 'Sans engagement · annulation en 1 clic',
  },
  classe_pro: {
    tag: 'Classe & Pro', desc: 'Pour enseigner et travailler à plusieurs, élèves inclus.',
    feats: ['Tout Maker', 'Espaces classe + 30 sièges élèves inclus', 'Distribution de projets et suivi des rendus', 'Historique de versions illimité', 'LED Matrix et LCD avancés', 'Facturation établissement (TVA)', 'Support prioritaire'],
    off: [], cta: trialDays.value > 0 ? `Essayer ${trialLabel.value} gratuitement` : 'Passer à Classe & Pro', note: trialDays.value > 0 ? `${trialLabel.value} d’essai, sans carte · siège supp. 0,50 €/mois TTC` : 'Sans engagement · siège supp. 0,50 €/mois TTC',
  },
}))
const cards = computed(() => pricing.value.map(plan => ({
  plan, ...copy.value[plan.code]!, hot: plan.code === 'maker',
  perMonth: plan.priceMonthlyCents === 0 ? 0 : period.value === 'mensuel' ? plan.priceMonthlyCents : Math.round(plan.priceYearlyCents / 12),
  billed: plan.priceMonthlyCents === 0 ? 'Gratuit pour toujours'
    : period.value === 'mensuel' ? `Facturé ${formatPrice(plan.priceMonthlyCents)} TTC chaque mois`
      : `Soit ${formatPrice(plan.priceYearlyCents)} TTC facturés une fois par an`,
  href: plan.code === 'decouverte' ? '/inscription' : `/inscription?plan=${plan.code}&periode=${period.value}`,
})))
const compare: [string, string | undefined, string, string, string][] = [
  ['Éditeur par blocs, simulateur, câblage', undefined, '✓', '✓', '✓'],
  ['Compilation + téléversement USB', undefined, '✓', '✓', '✓'],
  ['Projets', 'stockage cloud synchronisé', '5, en local', 'Illimités', 'Illimités'],
  ['Historique de versions', undefined, '—', '90 jours', 'Illimité'],
  ['Import .ino et .hex, partage par lien', undefined, '—', '✓', '✓'],
  ['Espaces classe et sièges élèves', undefined, '—', '—', '30 sièges inclus'],
  ['Support', undefined, 'Communauté', 'Email', 'Prioritaire'],
]
const faq = computed(() => [
  ['Puis-je annuler quand je veux ?', 'Oui, en un clic depuis « Mon abonnement », sans justification. Vous gardez l’accès payant jusqu’à la fin de la période déjà réglée, puis votre compte repasse en Découverte. Vos projets restent exportables en .ino.'],
  [trialDays.value > 0 ? `Comment fonctionne l’essai de ${trialLabel.value} ?` : 'Y a-t-il un essai gratuit ?', trialDays.value > 0 ? `Vous activez Maker ou Classe & Pro sans carte bancaire. À la fin des ${trialLabel.value}, rien n’est prélevé sans votre accord : vous choisissez de vous abonner ou vous continuez gratuitement en Découverte.` : 'Aucun essai n’est proposé actuellement : Découverte reste gratuit sans limite de durée, et les offres payantes sont sans engagement.'],
  ['Et si je suis enseignant, mes élèves paient-ils ?', 'Non. L’offre Classe & Pro inclut 30 sièges élèves : ils rejoignent votre espace avec un code de classe, sans abonnement élève ni carte. Au-delà de 30 élèves, chaque siège supplémentaire est facturé 0,50 €/mois.'],
  ['Les prix incluent-ils la TVA ?', 'Oui, tous les prix affichés sont TTC (TVA française de 20 % incluse). La facture détaillée HT / TVA / TTC est disponible dans votre espace.'],
] as const)
</script>

<template>
  <section id="tarifs" :class="$style.pricing" aria-labelledby="pricing-title">
    <h2 id="pricing-title">Commencez gratuitement, <span :class="$style.accent">évoluez quand vous voulez</span></h2>
    <p :class="$style.sub">L’éditeur, le simulateur, la compilation et le téléversement restent gratuits. L’abonnement ajoute le cloud : projets illimités et synchronisés, historique de versions, partage et espaces classe. Prix TTC, sans engagement<template v-if="trialDays > 0">, essai de {{ trialLabel }} sans carte</template>.</p>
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
          <li v-for="feat in card.feats" :key="feat">{{ feat }}</li>
          <li v-for="feat in card.off" :key="feat" :class="$style.off">{{ feat }}</li>
        </ul>
        <a :class="$style.cta" :href="card.href">{{ card.cta }}</a>
        <p :class="$style.note">{{ card.note }}</p>
      </article>
    </div>
    <div :class="$style.compare" aria-label="Comparatif détaillé des offres">
      <div :class="[$style.row, $style.head]"><span>Comparatif détaillé</span><span>Découverte</span><span>Maker</span><span>Classe &amp; Pro</span></div>
      <div v-for="row in compare" :key="row[0]" :class="$style.row">
        <span :class="$style.feat">{{ row[0] }}<small v-if="row[1]">{{ row[1] }}</small></span>
        <span v-for="(cell, i) in row.slice(2)" :key="i" :class="[$style.cell, cell === '✓' && $style.yes, cell === '—' && $style.no]">{{ cell }}</span>
      </div>
    </div>
    <h3 :class="$style.faqTitle">Questions sur les prix</h3>
    <!-- Accordéon natif : même attribut name = un seul bloc ouvert à la fois. -->
    <div :class="$style.faq">
      <details v-for="[q, a] in faq" :key="q" name="faq-prix" :class="$style.faqItem">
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
.toggle { display: inline-flex; background: var(--surface); border: 1px solid var(--line); border-radius: 9px; padding: 4px; gap: 4px; margin-bottom: 24px; }
.toggle button { padding: 9px 20px; border-radius: 6px; font-weight: 700; color: var(--muted); font-size: 15px; min-height: 44px; }
.toggle button[aria-pressed="true"] { background: var(--cta); color: var(--on-cta); }
.save { color: var(--accent); font-weight: 800; }
.toggle button[aria-pressed="true"] .save { color: inherit; }
.plans { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; align-items: stretch; }
.plan { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 28px; display: flex; flex-direction: column; position: relative; color: var(--fg); }
.hot { border: 2px solid var(--accent); }
.badge { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); background: var(--badge); color: var(--badge-text); font-weight: 800; font-size: 13px; padding: 5px 14px; border-radius: 999px; white-space: nowrap; }
.tag { color: var(--accent); font-size: 13.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.name { font-size: 24px; font-weight: 800; margin-top: 4px; }
.desc { color: var(--muted); font-size: 15px; margin-top: 6px; min-height: 45px; }
.price { font-size: 46px; font-weight: 800; margin: 14px 0 2px; line-height: 1; }
.price small { font-size: 17px; color: var(--muted); font-weight: 600; }
.billed { color: var(--muted); font-size: 14px; min-height: 21px; }
.plan ul { list-style: none; margin: 18px 0 24px; flex: 1; }
.plan li { padding: 8px 0 8px 24px; border-top: 1px solid var(--line); color: var(--muted); font-size: 15.5px; position: relative; }
.plan li::before { content: "✓"; position: absolute; left: 2px; color: var(--accent); font-weight: 800; }
.plan li.off { opacity: .55; }
.plan li.off::before { content: "—"; color: var(--muted); }
.cta { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 48px; padding: 10px 14px; border-radius: 8px; background: var(--cta); color: var(--on-cta); font-weight: 750; font-size: .95rem; text-decoration: none; text-align: center; }
.cta:hover { filter: brightness(.92); }
.note { text-align: center; color: var(--muted); font-size: 13.5px; margin-top: 12px; }
.compare { margin-top: 34px; border: 1px solid var(--line); border-radius: 18px; overflow: hidden; background: var(--surface); }
.row { display: grid; grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr)); gap: 10px; padding: 13px 20px; border-top: 1px solid var(--line); font-size: 15px; align-items: center; color: var(--muted); }
.row:first-child { border-top: none; }
.head { font-weight: 800; color: var(--fg); }
.head span:not(:first-child), .cell { text-align: center; }
.yes { color: var(--accent); font-weight: 800; }
.no { opacity: .6; }
.feat small { display: block; opacity: .7; font-size: 12.5px; }
.faqTitle { font-size: clamp(1.4rem, 2.4vw, 2rem); letter-spacing: -.04em; margin: 40px 0 16px; }
/* align-items:start : chaque bloc garde sa hauteur naturelle, aucun
   étirement à la hauteur du voisin de rangée. */
.faq { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
.faqItem { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 18px 20px; color: var(--fg); }
.faqQuestion { font-weight: 750; cursor: pointer; min-height: 44px; display: flex; align-items: center; gap: 16px; list-style: none; }
.faqQuestion::-webkit-details-marker { display: none; }
.faqQuestionText { flex: 1; min-width: 0; }
/* Marker à droite, centré verticalement sur la question, même multi-lignes. */
.faqMarker { flex: none; margin-left: auto; align-self: center; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border: 1px solid var(--line); border-radius: 999px; color: var(--accent); transition: transform .2s ease; }
.faqItem[open] .faqMarker { transform: rotate(180deg); }
.faqAnswer { color: var(--muted); line-height: 1.55; margin-top: 8px; }
@media (max-width: 980px) { .plans { grid-template-columns: 1fr; } }
@media (max-width: 880px) { .faq { grid-template-columns: 1fr; } }
@media (max-width: 700px) { .row { grid-template-columns: minmax(0, 1.3fr) repeat(3, minmax(0, .72fr)); padding: 11px 12px; font-size: 13px; gap: 6px; } }
</style>
