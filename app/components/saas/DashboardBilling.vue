<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BillingPeriod } from '#shared/saas/billing'
import type { SaasPlan } from '#shared/saas/plans'
import { annualDiscountPercent } from '#shared/saas/pricing'
import { promoDiscountedCents, type PromoLike } from '#shared/saas/promoCode'
import { dashboardTabPath } from '#shared/saas/dashboardTabs'
import ui from '~/assets/css/dashboard.module.css'

interface BillingInfo {
  plan: SaasPlan
  plans: SaasPlan[]
  subscription: {
    billingPeriod: BillingPeriod
    status: string
    cancelAt?: string | null
  } | null
  isOwner: boolean
  trialEligible: boolean
  trialDays: number
  billingConfigured: boolean
  billingDevMode: boolean
}
const props = defineProps<{
  syncing?: boolean
  billing: BillingInfo
  memberSince?: string
  nextDate?: string | null
  selectedCode: string
  active: boolean
  isCurrent: (plan: SaasPlan) => boolean
  cgvVersion: number | null
  promo: PromoLike | null
  promoInfo: string
  promoError: string
  pending: string
}>()
defineEmits<{ validate: [], subscribe: [code: string], portal: [], discovery: [], sync: [], classes: [], confirm: [], cancel: [] }>()
const period = defineModel<BillingPeriod>('period', { required: true })
const accepted = defineModel<boolean>('accepted', { required: true })
const code = defineModel<string>('code', { required: true })
const sub = computed(() => props.billing.subscription)
const selected = computed(() => props.billing.plans.find(plan => plan.code === props.selectedCode))
const cancelOpen = ref(false)
const cancellation = ref<HTMLElement>()
watch(cancelOpen, open => {
  if (open) cancellation.value?.focus()
}, { flush: 'post' })
watch([() => props.selectedCode, () => sub.value?.cancelAt, () => sub.value?.status], () => { cancelOpen.value = false })
const confirmation = ref<HTMLElement>()
watch(() => props.pending, () => confirmation.value?.focus(), { flush: 'post' })
const statusNames: Record<string, string> = {
  actif: 'Actif', essai: 'En essai', impaye: 'Impayé', annule: 'Annulé', pause: 'En pause', en_attente: 'En attente',
}
const status = computed(() => props.billing.isOwner ? 'Propriétaire' : props.billing.plan.code === 'decouverte' ? 'Actif' : statusNames[sub.value?.status ?? 'actif'] ?? sub.value?.status)
const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })
const date = (value: string) => dateFormat.format(new Date(value))
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
// L’éligibilité seule ne suffit pas pour un abonné qui n’a jamais utilisé d’essai.
const trialOffered = computed(() => !props.billing.isOwner && !props.active && props.billing.trialEligible)
const trialLabel = computed(() => props.billing.trialDays === 1 ? '1 jour' : `${props.billing.trialDays} jours`)
const annual = computed(() => period.value === 'annuel')
const annualLabel = computed(() => {
  const discounts = props.billing.plans.filter(p => p.code !== 'decouverte')
    .map(p => annualDiscountPercent(p.priceMonthlyCents, p.priceYearlyCents))
  const discount = discounts[0]
  return discount && discount > 0 && discounts.every(d => d === discount) ? `Annuel −${discount} %` : 'Annuel'
})
const canPay = computed(() => props.billing.billingConfigured && accepted.value && !props.pending)
const price = (p: SaasPlan) => annual.value ? p.priceYearlyCents : p.priceMonthlyCents
const subtotal = computed(() => selected.value ? price(selected.value) : 0)
const total = computed(() => props.promo && !props.active ? promoDiscountedCents(subtotal.value, props.promo) : subtotal.value)
const checkoutUrl = (p: SaasPlan, value = period.value) => dashboardTabPath('subscription', `?plan=${p.code}&periode=${value}`)
function choosePlan(plan: SaasPlan, value = period.value) {
  return navigateTo(checkoutUrl(plan, value), { replace: true })
}
function changePeriod(value: BillingPeriod) {
  if (selected.value) return choosePlan(selected.value, value)
  period.value = value
}
function action(plan: SaasPlan) {
  if (props.isCurrent(plan)) return props.billing.isOwner ? 'Plan actuel — propriétaire' : 'Plan actuel'
  if (plan.code === 'decouverte') return props.active ? (sub.value?.cancelAt ? 'Retour programmé' : 'Repasser à Découverte') : 'Gratuit'
  if (props.billing.isOwner) return 'Inclus'
  if (!props.active) return `Passer à ${plan.name}`
  return plan.code === props.billing.plan.code ? `Passer en ${period.value}` : `Changer pour ${plan.name}`
}
function description(plan: SaasPlan) {
  if (plan.code === 'decouverte') return 'Pour découvrir l’éditeur et faire vos premiers montages.'
  if (plan.code === 'classe_pro' && plan.classesEnabled) return 'Pour enseigner et travailler à plusieurs, élèves inclus.'
  return plan.maxCloudProjects == null ? 'Pour créer sans limite et retrouver vos projets partout.' : 'Pour créer et retrouver vos projets partout.'
}
</script>

<template>
  <section :class="ui.stack">
    <div v-if="selected">
      <h2 :class="ui.pageTitle"><span :class="$style.hidden">Mon abonnement · </span>Choisir / changer d'offre</h2>
      <p :class="ui.subtitle">Choisissez votre offre et sa période de facturation. <template v-if="trialOffered && selected.code !== 'decouverte'">Vous pouvez bénéficier d’un essai gratuit de {{ trialLabel }}.</template></p>
    </div>
    <template v-else>
      <div>
        <h2 :class="ui.pageTitle">Mon abonnement</h2>
        <p :class="ui.subtitle">Votre plan, votre échéance et votre moyen de paiement. Vous pouvez changer d’offre depuis votre espace.</p>
      </div>
      <section :class="ui.panel">
        <div :class="$style.current">
          <div>
            <strong :class="ui.title">{{ billing.plan.name }}<template v-if="active"> — {{ sub?.billingPeriod }}</template></strong>
            <p v-if="billing.isOwner" :class="ui.muted">Compte propriétaire, abonnement interne gratuit, sans limites.</p>
            <p v-else-if="active" :class="ui.muted">
              Tarif public {{ sub?.billingPeriod === 'annuel' ? euros(billing.plan.priceYearlyCents) + ' TTC / an' : euros(billing.plan.priceMonthlyCents) + ' TTC / mois' }}
              <template v-if="nextDate"> · prochaine échéance le {{ date(nextDate) }}</template>
            </p>
            <p v-else :class="ui.muted">Aucun abonnement payant en cours.</p>
          </div>
          <div :class="ui.actions">
            <span :class="[ui.badge, $style.currentBadge]">Plan actuel</span>
            <span :class="[ui.badge, (billing.isOwner || !sub || billing.plan.code === 'decouverte' || sub.status === 'actif') && ui.success]">{{ status }}</span>
          </div>
        </div>
        <dl :class="$style.details">
          <div v-if="active"><dt>Moyen de paiement</dt><dd>Géré sur le portail sécurisé de Stripe</dd></div>
          <div v-if="active && sub?.cancelAt"><dt>Fin de l’abonnement</dt><dd>Retour à Découverte le {{ date(sub.cancelAt) }}</dd></div>
          <div v-else-if="nextDate"><dt>{{ sub?.status === 'essai' ? 'Fin de l’essai' : 'Renouvellement' }}</dt><dd>Le {{ date(nextDate) }}</dd></div>
          <div v-if="memberSince"><dt>Membre depuis</dt><dd>{{ date(memberSince) }}</dd></div>
        </dl>
        <div :class="[ui.actions, $style.manage]">
          <button v-if="billing.isOwner" type="button" :class="ui.primary" @click="$emit('classes')">Gérer ma classe</button>
          <button v-else type="button" :class="ui.secondary" :disabled="!billing.billingConfigured" @click="$emit('portal')">{{ active ? 'Mettre à jour la carte' : 'Gérer mon abonnement (portail Stripe)' }}</button>
          <button v-if="!billing.isOwner && billing.billingConfigured && !billing.billingDevMode" type="button" :class="ui.secondary" :disabled="syncing" @click="$emit('sync')">{{ syncing ? 'Vérification…' : 'Synchroniser avec Stripe' }}</button>
          <NuxtLink to="/dashboard/factures" :class="ui.secondary">Historique des factures</NuxtLink>
          <button v-if="active && !sub?.cancelAt" type="button" :class="[ui.secondary, $style.cancel]" :disabled="!billing.billingConfigured" :aria-expanded="cancelOpen" @click="cancelOpen = !cancelOpen">Annuler l'abonnement</button>
        </div>
      </section>
    </template>
    <section v-if="active && !sub?.cancelAt && cancelOpen" ref="cancellation" tabindex="-1" aria-labelledby="cancel-title" :class="[ui.panel, $style.warning]">
      <h3 :class="ui.title" id="cancel-title">Repasser au plan Découverte ?</h3>
      <p>Vous gardez les avantages du plan {{ billing.plan.name }} jusqu’{{ nextDate ? 'au ' + date(nextDate) : 'à la fin de la période en cours' }}. Vous passerez ensuite au plan gratuit Découverte, sans renouvellement. Vos projets et vos factures seront conservés.</p>
      <div :class="ui.actions">
        <button type="button" :class="ui.primary" :disabled="syncing" @click="$emit('discovery')">{{ syncing ? 'Vérification…' : 'Confirmer la résiliation' }}</button>
        <button type="button" :class="ui.secondary" :disabled="syncing" @click="cancelOpen = false">Finalement je reste</button>
      </div>
    </section>

    <p v-if="!billing.isOwner && sub?.status === 'impaye'" :class="ui.error" role="alert">
      Paiement en échec.
      <button type="button" :class="ui.link" :disabled="!billing.billingConfigured" @click="$emit('portal')">Régulariser sur le portail Stripe</button>
    </p>
    <div :class="ui.row">
      <div v-if="!selected">
        <h3 :class="ui.title">{{ billing.isOwner ? 'Offres disponibles' : 'Changer de plan' }}</h3>
        <p v-if="active" :class="ui.muted">Changement entre offres payantes avec prorata immédiat. Retour à Découverte à la fin de la période en cours.</p>
        <p v-else-if="billing.isOwner" :class="ui.muted">Tarifs TTC proposés à vos clients. Votre compte ne nécessite aucun paiement.</p>
        <p v-else-if="trialOffered" :class="ui.muted">Essai unique de {{ trialLabel }} sur les offres payantes.</p>
      </div>
      <div :class="$style.period" role="group" aria-label="Périodicité">
        <button type="button" :aria-pressed="!annual" @click="changePeriod('mensuel')">Mensuel</button>
        <button type="button" :aria-pressed="annual" @click="changePeriod('annuel')">{{ annualLabel }}</button>
      </div>
      <NuxtLink v-if="selected" to="/dashboard/abonnement" :class="ui.link">← Mon abonnement</NuxtLink>
    </div>
    <div :class="selected ? $style.checkout : ui.stack">
      <div :class="ui.stack">
        <section v-if="selected" :class="[ui.panel, $style.options]" aria-label="Choix du plan">
          <h3 :class="ui.title">Choix du plan</h3>
          <label v-for="p in billing.plans" :key="p.code" :class="$style.option" :data-selected="p.code === selected.code">
            <input :class="$style.hidden" type="radio" name="plan" :value="p.code" :checked="p.code === selected.code" @change="choosePlan(p)" />
            <span :class="$style.radio" aria-hidden="true">
              <img v-if="p.code === selected.code" src="/figma-dashboard/checked.svg" alt="" />
              <DashboardIcon v-else name="radio" :width="20" :height="20" />
            </span>
            <span :class="$style.copy">
              <span :class="ui.actions"><strong>{{ p.name }}</strong><span v-if="p.code === 'maker'" :class="ui.badge">Le plus choisi</span></span>
              <span :class="ui.muted">{{ description(p) }}</span>
            </span>
            <span :class="$style.rate">
              <strong>{{ p.code === 'decouverte' ? '0 €' : euros(price(p)) + (annual ? ' / an' : ' / mois') }}</strong>
              <small>{{ p.code === 'decouverte' ? 'pour toujours' : annual ? euros(Math.round(price(p) / 12)) + ' / mois' : 'facturé mensuellement' }}</small>
            </span>
          </label>
          <p :class="ui.muted">Prix TTC. Le paiement annuel couvre douze mois en une seule fois.</p>
        </section>
        <div v-else :class="$style.plans">
          <article v-for="p in billing.plans" :key="p.code" :class="[ui.panel, $style.plan]">
            <span v-if="p.code === 'decouverte'" :class="[ui.badge, ui.success]">GRATUIT</span>
            <span v-else-if="billing.plan.code === p.code" :class="ui.badge">PLAN ACTUEL<template v-if="active"> — {{ sub?.billingPeriod?.toUpperCase() }}</template></span>
            <h4>{{ p.name }}</h4>
            <strong :class="[$style.price, p.code === 'decouverte' && $style.free]">{{ p.code === 'decouverte' ? '0 €' : euros(price(p)) + (annual ? '/an' : '/mois') }}</strong>
            <p :class="ui.muted">{{ description(p) }}</p>
            <NuxtLink v-if="!billing.isOwner && p.code !== 'decouverte'" :class="ui.link" :to="checkoutUrl(p)">
              {{ annual ? euros(Math.round(price(p) / 12)) + ' TTC/mois' : euros(p.priceYearlyCents) + ' TTC/an' }} · Voir l’offre →
            </NuxtLink>
            <button v-if="p.code === 'decouverte' && active" type="button" :class="ui.secondary" :disabled="!!sub?.cancelAt || !billing.billingConfigured || syncing" :aria-expanded="cancelOpen" @click="cancelOpen = true">{{ action(p) }}</button>
            <button v-else type="button" :class="ui.secondary" :disabled="billing.isOwner || p.code === 'decouverte' || isCurrent(p) || !canPay" @click="$emit('subscribe', p.code)">{{ action(p) }}</button>
          </article>
        </div>

        <section v-if="!billing.isOwner && selected?.code !== 'decouverte'" :class="ui.panel">
          <h3 :class="ui.title">Paiement</h3>
          <p v-if="!billing.billingConfigured" :class="ui.muted">Paiement Stripe non configuré sur ce serveur. Aucun prélèvement n’est possible pour le moment.</p>
          <p v-else :class="ui.muted">Paiement hébergé par Stripe en mode test pendant la bêta. Aucune carte ne transite par ArduinoBlock Studio.{{ billing.billingDevMode ? ' Mode développement local · paiement simulé.' : '' }}</p>
          <p v-if="active" :class="ui.muted">Votre abonnement conserve son prix jusqu’au changement d’offre. Stripe facture ou crédite le prorata sur le même abonnement. Vous pourrez confirmer le changement à l’étape suivante.</p>
          <template v-else>
            <form :class="$style.promo" @submit.prevent="$emit('validate')">
              <label :class="ui.field">Code promo (optionnel)<input v-model="code" aria-label="Code promo" maxlength="64" /></label>
              <button type="submit" :class="ui.secondary">Vérifier le code</button>
            </form>
            <p v-if="promoInfo" :class="ui.info" role="status">{{ promoInfo }}</p>
            <p v-if="promoError" :class="ui.error" role="alert">{{ promoError }}</p>
          </template>
          <label :class="$style.terms">
            <input v-model="accepted" type="checkbox" />
            <span>J'accepte les <NuxtLink :class="ui.link" to="/cgv" target="_blank" rel="noopener">conditions générales de vente et d'utilisation</NuxtLink><template v-if="cgvVersion"> (version {{ cgvVersion }})</template> et je demande l'exécution immédiate de l'abonnement en renonçant expressément à mon droit de rétractation pour ce contenu numérique (art. L221-28 du Code de la consommation).</span>
          </label>
        </section>
      </div>
      <aside v-if="selected" :class="ui.stack">
        <section :class="ui.panel">
          <div>
            <h3 :class="ui.title">Résumé de la commande</h3>
            <p :class="ui.muted">{{ selected.name }}<template v-if="selected.code !== 'decouverte'"> — {{ period }}</template></p>
          </div>
          <template v-if="selected.code === 'decouverte'">
            <p :class="ui.muted">Offre gratuite, sans renouvellement.</p>
            <p v-if="active && sub?.cancelAt">Retour à Découverte le {{ date(sub.cancelAt) }}</p>
            <button v-else-if="active" :class="ui.primary" type="button" :disabled="!billing.billingConfigured || syncing" @click="cancelOpen = true">Repasser à Découverte</button>
          </template>
          <template v-else>
            <dl :class="[$style.details, $style.summary]" aria-live="polite">
              <div><dt>{{ selected.name }} (1 {{ annual ? 'an' : 'mois' }})</dt><dd>{{ euros(subtotal) }}</dd></div>
              <div v-if="promo && !active"><dt>Code {{ promo.code }}</dt><dd :class="$style.free">−{{ euros(subtotal - total) }}</dd></div>
              <div v-if="trialOffered"><dt>Essai de {{ trialLabel }}</dt><dd>0,00 € aujourd’hui</dd></div>
              <div><dt>{{ active ? 'Tarif TTC hors prorata' : 'Premier prélèvement TTC estimé' }}</dt><dd>{{ euros(total) }}</dd></div>
            </dl>
            <p v-if="!active && code.trim() && !promo" :class="ui.muted">Vérifiez votre code pour afficher la remise.</p>
            <p v-if="active" :class="ui.muted">Stripe calcule le prorata exact au moment du changement. Aucun nouvel essai.</p>
            <button type="button" :class="ui.primary" :disabled="isCurrent(selected) || !canPay" @click="$emit('subscribe', selected.code)">{{ action(selected) }}</button>
          </template>
        </section>
        <section :class="ui.panel">
          <h3 :class="ui.title">Conditions de l’offre</h3>
          <template v-if="selected.code !== 'decouverte'">
            <strong>Renouvellement</strong>
            <p :class="ui.muted">Automatique {{ annual ? 'chaque année' : 'chaque mois' }}. Vous pouvez résilier depuis votre portail Stripe.</p>
            <strong>Facturation</strong>
            <p :class="ui.muted">Après chaque paiement, votre facture Abby est disponible dans votre espace.</p>
          </template>
          <strong>Vos projets vous appartiennent</strong>
          <p :class="ui.muted">Exportez vos projets au format .ino depuis l’éditeur.</p>
        </section>
      </aside>
    </div>
    <section v-if="pending" ref="confirmation" tabindex="-1" :class="[ui.panel, $style.warning]" role="alertdialog" aria-label="Confirmer le changement de plan">
      <p>{{ pending }}</p>
      <div :class="ui.actions">
        <button type="button" :class="ui.primary" :disabled="!accepted" @click="$emit('confirm')">Confirmer le changement</button>
        <button type="button" :class="ui.secondary" @click="$emit('cancel')">Annuler</button>
      </div>
    </section>
    <slot v-if="!selected && !billing.isOwner" />
  </section>
</template>

<style module>
.hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.current { display: grid; gap: 16px; }
.details { margin: 15px 0 0; font-size: 13px; border-bottom: 1px solid var(--dash-divider); }
.details > div {
  padding: 12px 4px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  border-top: 1px solid var(--dash-divider);
}
.details dt { color: var(--saas-muted); }
.details dd { margin: 0; }
button.cancel { border-color: light-dark(#fecaca, #773842); color: var(--saas-error); }
section.warning { background: light-dark(#fffbeb, #2a2008); border-color: #f59e0b; }
.warning p { color: light-dark(#92400e, #fde68a); }
.period { display: inline-flex; gap: 4px; padding: 4px; border-radius: 999px; background: var(--dash-divider); }
.period button {
  color: var(--saas-muted);
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  border-radius: 999px;
  padding: 9px 22px;
}
.period button[aria-pressed=true] { color: #fff; background: light-dark(#0f172a, #0b1220); }
.plans { display: grid; gap: 16px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
article.plan { display: flex; flex-direction: column; gap: 12px; padding: 20px; min-height: 322px; }
.plan h4 { font-size: 18px; font-weight: 700; }
.plan a { font-size: 13px; }
.plan button { margin-top: auto; }
.price { font-size: 26px; font-weight: 800; }
.free { color: light-dark(#166534, #86efac); }

.checkout { display: grid; grid-template-columns: minmax(0, 1fr) min(39%, 420px); align-items: start; gap: 24px; }
.option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  cursor: pointer;
}
.option + .option { margin-top: 16px; }
.option + .option::before {
  content: "";
  position: absolute;
  inset: -16px 0 auto;
  border-top: 1px solid var(--dash-divider);
}
.option:focus-within { outline: 2px solid var(--saas-link); outline-offset: 3px; }
.option[data-selected=true] { background: light-dark(#ecfeff, #083344); box-shadow: inset 3px 0 #14b8a6; }
.radio { flex: none; }
.radio img { display: block; }
.copy, .rate { display: grid; gap: 2px; min-width: 0; }
.copy { flex: 1; }
.copy strong { font-size: 16px; }
.rate { text-align: right; }
.rate strong { font-size: 17px; font-weight: 800; }
.rate small { font-size: 11px; color: var(--saas-muted); }
.promo { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: end; }
.terms { display: flex; align-items: flex-start; gap: 10px; font-size: 13px; cursor: pointer; }
.terms input { flex: none; width: 18px; height: 18px; cursor: pointer; }
.terms a { text-decoration: underline; }
.summary > div { grid-template-columns: minmax(0, 1fr) auto; }
.summary dt { color: inherit; }
.summary dd { font-weight: 600; text-align: right; }
.summary > div:last-child { font-weight: 700; }

@media (min-width: 801px) and (max-width: 1150px) {
  .checkout { grid-template-columns: minmax(0, 1fr); }
  article.plan { padding: 14px; }
  .price { font-size: 21px; }
  .plan button { padding-inline: 8px; }
}
@media (max-width: 800px) {
  .current { grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: start; }
  .current .currentBadge, .options h3, .option .radio, .option + .option::before { display: none; }
  .details { border-bottom: 0; margin-top: 0; font-size: 12.5px; }
  .details > div { padding: 12px 0; gap: 6px; grid-template-columns: minmax(0, 1fr); }
  .details > div:first-child { padding-top: 0; border-top: none; }
  .details > div:last-child { padding-bottom: 0; }
  .details dt { color: inherit; font-size: 14px; font-weight: 600; }
  .details dd { color: var(--saas-muted); }
  div.manage { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: stretch; }
  .manage > :first-child, .manage > :last-child:nth-child(2) { grid-column: 1 / -1; }
  .manage > :first-child, .manage > a { color: var(--dash-on-accent); background: var(--dash-accent); border-color: transparent; }
  .period { gap: 8px; padding: 0; background: transparent; }
  .period button { font-size: 12px; line-height: 17px; padding: 6px 10px; background: light-dark(#eef4f6, #1b2740); }
  .period button[aria-pressed=true] { color: var(--saas-link); background: var(--dash-soft); }
  .checkout, .promo, .plans { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  article.plan { padding: 16px; min-height: unset; gap: 10px; }
  .price { font-size: 26px; }
  section.options { background: transparent; border: 0; padding: 0; gap: 14px; }
  .option, .option + .option {
    display: grid;
    gap: 12px;
    margin-top: 0;
    padding: 16px;
    background: var(--saas-card);
    border-radius: 16px;
    border: 1px solid var(--saas-line);
  }
  .option[data-selected=true] { border-color: var(--dash-accent); background: var(--saas-card); box-shadow: none; }
  .rate { text-align: left; gap: 6px; }
  .rate strong { font-size: 14px; font-weight: 600; }
  .rate small { font-size: 12.5px; }
  .summary > div { grid-template-columns: minmax(0, 1fr) auto; }
  .summary dd { font-size: 14px; color: inherit; }
}
</style>
