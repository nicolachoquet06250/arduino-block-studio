<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { planAllowsClasses } from '#shared/saas/plans'
import { authPathWithRedirect } from '#shared/saas/authRedirect'
useSeoMeta({ title: 'Mon espace — ArduinoBlock Studio' })
const route = useRoute()
// ?onglet=projets : arrivée directe sur le formulaire de création
// (bouton « Créer un projet » de la home connectée), même flux que
// « + Nouveau projet » de la Vue d'ensemble.
const tab = ref(route.query.onglet === 'abonnement' ? 'subscription' : route.query.onglet === 'classe' ? 'classes' : route.query.onglet === 'profil' ? 'profile' : route.query.onglet === 'projets' ? 'projects' : 'overview')
const preselectedPlan = ref(String(route.query.plan ?? ''))
const session = ref<any>(null); const overview = ref<any>(null); const projects = ref<any[]>([])
const invoices = ref<any[]>([]); const subInfo = ref<any>(null); const classes = ref<any[]>([])
const error = ref(''); const info = ref('')
const newProject = ref(''); const newClass = ref(''); const period = ref<'mensuel' | 'annuel'>(route.query.periode === 'annuel' ? 'annuel' : 'mensuel')
const profile = ref<any>({})
const totp = ref<any>(null); const totpCode = ref('')
const acceptTerms = ref(false)
// Changement de plan sur abonnement en cours (ADR-0036) : confirmation
// explicite avec prorata annoncé avant l'appel serveur (estimation
// calculée côté serveur quand elle est honnête, sinon mention Stripe).
const pendingChange = ref<any>(null)
// « Ma classe » masqué hors Classe & Pro / propriétaire (plan réel chargé).
const visibleGroups = computed(() => groups
  .map(([group, items]) => [group, items.filter(([key]) => key !== 'classes' || planAllowsClasses(subInfo.value?.plan))] as const)
  .filter(([, items]) => items.length))
const groups = [
  ['Mon espace', [['overview', 'Vue d’ensemble'], ['projects', 'Mes projets'], ['classes', 'Ma classe']]],
  ['Mon compte', [['profile', 'Mon profil'], ['subscription', 'Mon abonnement'], ['invoices', 'Factures'], ['security', 'Sécurité'], ['preferences', 'Préférences']]],
  ['Aide', [['help', 'Aide / Support']]],
] as const
async function load() {
  try {
    session.value = await $fetch('/api/auth/session')
    overview.value = await $fetch('/api/me/overview')
    profile.value = { ...overview.value.user }
    projects.value = (await $fetch<any>('/api/me/projects')).projects
    invoices.value = (await $fetch<any>('/api/me/invoices')).invoices
    subInfo.value = await $fetch('/api/me/subscription')
    if (planAllowsClasses(subInfo.value.plan)) classes.value = (await $fetch<any>('/api/me/classes')).classes
    else if (tab.value === 'classes') { tab.value = 'subscription'; info.value = 'Ma classe est incluse dans le plan Classe & Pro.' }
  } catch (e: any) {
    if (e?.statusCode === 401 || e?.response?.status === 401) await navigateTo(authPathWithRedirect('/connexion', route.fullPath))
    else error.value = e?.data?.statusMessage ?? 'Espace momentanément indisponible.'
  }
}
onMounted(load)
async function createProject() {
  try {
    await $fetch('/api/me/projects', { method: 'POST', body: { name: newProject.value } })
    newProject.value = ''; info.value = 'Projet créé.'; await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Création impossible.' }
}
async function removeProject(id: number) {
  await $fetch(`/api/me/projects/${id}`, { method: 'DELETE' }); await load()
}
async function saveProfile() {
  await $fetch('/api/me/profile', { method: 'PATCH', body: profile.value })
  info.value = 'Profil enregistré.'; await load()
}
async function createClass() {
  await $fetch('/api/me/classes', { method: 'POST', body: { name: newClass.value } })
  newClass.value = ''; await load()
}
async function enrollTotp() { totp.value = await $fetch('/api/auth/totp/enroll', { method: 'POST' }) }
async function verifyTotp() {
  try { await $fetch('/api/auth/totp/verify', { method: 'POST', body: { code: totpCode.value } }); info.value = 'Double authentification activée.'; totp.value = null; await load() }
  catch (e: any) { error.value = e?.data?.statusMessage ?? 'Code incorrect.' }
}
async function disableTotp() { await $fetch('/api/auth/totp/disable', { method: 'POST' }); await load() }
const hasActivePaidSub = computed(() => !subInfo.value?.isOwner
  && ['maker', 'classe_pro'].includes(subInfo.value?.plan?.code)
  && ['actif', 'essai', 'impaye'].includes(subInfo.value?.subscription?.status ?? ''))
const isCurrentExact = (p: any) => p.code === subInfo.value?.plan?.code
  && (!hasActivePaidSub.value || period.value === (subInfo.value?.subscription?.billingPeriod ?? 'mensuel'))
async function subscribe(planCode: string) {
  if (!acceptTerms.value) { error.value = 'Veuillez accepter les conditions générales et la renonciation au droit de rétractation pour le contenu numérique avant de payer.'; return }
  error.value = ''
  try {
    if (hasActivePaidSub.value) {
      // Abonnement en cours : jamais de second Checkout, confirmation
      // du changement immédiat avec prorata d'abord.
      const preview = await $fetch<any>('/api/me/billing/plan-change/preview', { method: 'POST', body: { planCode, period: period.value } })
      const target = subInfo.value.plans.find((p: any) => p.code === planCode)
      pendingChange.value = { ...preview, planName: target?.name ?? planCode,
        targetAmountCents: period.value === 'annuel' ? target?.priceYearlyCents : target?.priceMonthlyCents }
      return
    }
    const { url } = await $fetch<any>('/api/me/billing/checkout', { method: 'POST', body: { planCode, period: period.value } })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Paiement indisponible.' }
}
async function confirmChange() {
  const pending = pendingChange.value
  if (!pending) return
  try {
    const result = await $fetch<any>('/api/me/billing/checkout', { method: 'POST', body: { planCode: pending.planCode, period: pending.period } })
    pendingChange.value = null
    if (result.invoiceUrl) { await navigateTo(result.invoiceUrl, { external: true }); return }
    info.value = result.trialing
      ? `Plan changé immédiatement pour ${pending.planName}, sans nouvel essai : votre essai en cours se termine le ${new Date(result.trialEndsAt).toLocaleDateString('fr-FR')}, le nouveau plan sera facturé à partir de cette date.`
      : result.prorationCents > 0
        ? `Plan changé immédiatement pour ${pending.planName} : prorata de ${euros(result.prorationCents)} TTC facturé tout de suite par Stripe, facture Abby à suivre dans vos factures.`
        : result.prorationCents < 0
          ? `Plan changé immédiatement pour ${pending.planName} : prorata de ${euros(-result.prorationCents)} TTC crédité sur votre solde Stripe, déduit de vos prochaines factures.`
          : `Plan changé immédiatement pour ${pending.planName} avec prorata calculé par Stripe, sans second abonnement ni nouvel essai.`
    await load()
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Changement de plan impossible.' }
}
const pendingChangeText = computed(() => {
  const pc = pendingChange.value
  if (!pc) return ''
  if (pc.trialing)
    return `Changement immédiat pour ${pc.planName} (${pc.period}), sans nouvel essai : votre essai en cours se termine le ${new Date(pc.trialEndsAt).toLocaleDateString('fr-FR')} et rien n'est prélevé maintenant. Le nouveau plan (${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}) sera facturé à partir de cette date, sur le même abonnement.`
  if (pc.estimateCents > 0)
    return `Changement immédiat pour ${pc.planName} (${pc.period}) sur votre abonnement actuel, sans nouvel essai : environ ${euros(pc.estimateCents)} TTC de prorata seront facturés tout de suite pour le reste de la période en cours (montant exact calculé par Stripe), puis ${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}.`
  if (pc.estimateCents < 0)
    return `Changement immédiat pour ${pc.planName} (${pc.period}) sur votre abonnement actuel, sans nouvel essai : environ ${euros(-pc.estimateCents)} TTC de prorata vous seront crédités sur votre solde Stripe et déduits de vos prochaines factures, puis ${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}.`
  return `Changement immédiat pour ${pc.planName} (${pc.period}) sur votre abonnement actuel, sans nouvel essai : la nouvelle période démarre maintenant, Stripe facture le nouveau plan et crédite au prorata le temps non utilisé de l'ancienne période (montant exact calculé par Stripe), puis ${euros(pc.targetAmountCents)} TTC/${pc.period === 'annuel' ? 'an' : 'mois'}.`
})
async function openPortal() {
  try {
    const { url } = await $fetch<any>('/api/me/billing/portal', { method: 'POST' })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Portail indisponible.' }
}
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
</script>
<template>
  <!-- Dashboard : pas de lien « Éditeur » dans la navigation (demande
       Nicolas 2026-12-18) et footer du site comme les autres pages. -->
  <SaasShell title="Mon espace client" hide-editor-link site-footer :subtitle="session ? `${session.user.displayName} · Plan ${session.plan?.name}${session.isOwner ? ' · propriétaire' : ''}` : 'Chargement…'" :display-name="session?.user.displayName">
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info">{{ info }}</p>
    <div :class="$style.layout">
      <nav :class="$style.side" aria-label="Sections de mon espace">
        <template v-for="[group, items] in visibleGroups" :key="group">
          <h4 :class="$style.sideGroup">{{ group }}</h4>
          <button v-for="[key, label] in items" :key="key" type="button" :data-active="tab === key" :aria-selected="tab === key" @click="tab = key">{{ label }}</button>
        </template>
        <!-- Lien Administration réservé au propriétaire uniquement
             (session.isOwner renvoyé par /api/auth/session) : invisible
             pour support, finance, super admin non-propriétaire et client.
             L'accès /admin reste vérifié côté serveur. -->
        <template v-if="session?.isOwner">
          <h4 :class="$style.sideGroup">Propriétaire</h4>
          <a href="/admin" :class="$style.sideLink">Administration</a>
        </template>
      </nav>
      <div :class="$style.content">
        <template v-if="tab === 'overview' && overview">
          <div>
            <h2 :class="$style.hello">Bonjour {{ overview.user.displayName }} 👋</h2>
            <p :class="$style.muted">Votre espace personnel — uniquement vos projets, votre usage et votre compte.</p>
            <div :class="$style.inline" style="margin-top:16px">
              <button type="button" :class="$style.primary" @click="tab = 'projects'">+ Nouveau projet</button>
              <a href="/editor/" :class="$style.ghostBtn">Importer .ino / .hex</a>
              <!-- Boutons « Éditeur de câblage » et « Ouvrir l’éditeur »
                   retirés de la Vue d’ensemble (demande Nicolas
                   2026-12-18 ; la home, elle, garde ses boutons câblage). -->
            </div>
          </div>
          <div :class="$style.grid">
            <SaasCard title="Plan actuel"><p :class="$style.big">{{ overview.plan.name }}</p><p>{{ overview.isOwner ? 'propriétaire · interne gratuit · sans limites' : (overview.subscription?.status ?? 'actif') }}</p></SaasCard>
            <SaasCard title="Projets cloud"><p :class="$style.big">{{ overview.projectCount }}</p><p>{{ overview.plan.maxCloudProjects ? `sur ${overview.plan.maxCloudProjects}` : 'illimités' }}</p></SaasCard>
            <SaasCard title="Sécurité"><p :class="$style.big">{{ overview.totpEnabled ? '2FA active' : '2FA inactive' }}</p><button type="button" :class="$style.linkBtn" @click="tab = 'security'">Gérer</button></SaasCard>
          </div>
          <SaasCard title="Projets récents">
            <ul :class="$style.list"><li v-for="p in overview.projects" :key="p.id"><strong>{{ p.name }}</strong><span>{{ p.description }}</span><a href="/editor/">Ouvrir</a></li></ul>
            <p v-if="!overview.projects.length">Aucun projet cloud pour le moment.</p>
          </SaasCard>
          <SaasCard title="Votre usage">
            <div :class="$style.gauge">
              <div :class="$style.gaugeHead"><b>Projets cloud</b><span>{{ overview.projectCount }} / {{ overview.plan.maxCloudProjects ?? 'illimités' }}</span></div>
              <div :class="$style.gaugeBar"><i :style="{ width: overview.plan.maxCloudProjects ? Math.min(100, overview.projectCount / overview.plan.maxCloudProjects * 100) + '%' : '8%' }" /></div>
            </div>
            <p :class="$style.muted">Historique de versions : {{ overview.plan.maxHistoryVersions ? overview.plan.maxHistoryVersions + ' versions' : 'illimité' }} · Sièges classe : {{ overview.plan.classesEnabled ? 'inclus dans Classe & Pro' : 'non inclus dans ' + overview.plan.name }}</p>
          </SaasCard>
        </template>
        <SaasCard v-else-if="tab === 'projects'" title="Mes projets">
          <form :class="$style.inline" @submit.prevent="createProject">
            <input v-model="newProject" placeholder="Nom du nouveau projet" required />
            <button :class="$style.primary">Créer</button>
          </form>
          <ul :class="$style.list">
            <li v-for="p in projects" :key="p.id"><strong>{{ p.name }}</strong><span>{{ p.visibility }}</span><a href="/editor/">Ouvrir dans l’éditeur</a><button type="button" @click="removeProject(p.id)">Supprimer</button></li>
          </ul>
        </SaasCard>
        <SaasCard v-else-if="tab === 'classes'" title="Ma classe">
          <template v-if="subInfo?.plan.classesEnabled">
            <form :class="$style.inline" @submit.prevent="createClass"><input v-model="newClass" placeholder="Nom de la classe" required /><button :class="$style.primary">Créer la classe</button></form>
            <ul :class="$style.list"><li v-for="cl in classes" :key="cl.id"><strong>{{ cl.name }}</strong><span>Code : {{ cl.joinCode }}</span></li></ul>
          </template>
          <p v-else>Ma classe est incluse dans le plan Classe &amp; Pro. <button type="button" :class="$style.linkBtn" @click="tab = 'subscription'">Voir les offres</button></p>
        </SaasCard>
        <SaasCard v-else-if="tab === 'profile'" title="Mon profil">
          <form :class="$style.form" @submit.prevent="saveProfile">
            <fieldset :class="$style.formSection">
              <legend>Identité</legend>
              <label>Nom affiché<input v-model="profile.displayName" /></label>
              <label>Email<input :value="profile.email" disabled /></label>
            </fieldset>
            <fieldset :class="$style.formSection">
              <legend>Facturation</legend>
              <label>Nom facturé<input v-model="profile.billingName" placeholder="Nom ou raison sociale sur vos factures" /></label>
              <p :class="$style.muted">Nom qui apparaîtra sur vos factures. Laissez vide pour utiliser votre nom affiché.</p>
              <label>TVA intracommunautaire<input v-model="profile.billingVatNumber" /></label>
            </fieldset>
            <fieldset :class="$style.formSection">
              <legend>Adresse</legend>
              <label>Adresse de facturation<input v-model="profile.billingAddress" /></label>
            </fieldset>
            <button :class="$style.primary">Enregistrer</button>
          </form>
        </SaasCard>
        <SaasCard v-else-if="tab === 'subscription' && subInfo" title="Mon abonnement">
          <p>Plan actuel : <strong>{{ subInfo.plan.name }}</strong> — {{ subInfo.isOwner ? 'propriétaire, abonnement interne gratuit, sans limites' : (subInfo.subscription?.status ?? 'actif') }}<span v-if="!subInfo.isOwner && subInfo.subscription?.currentPeriodEnd"> · période jusqu’au {{ new Date(subInfo.subscription.currentPeriodEnd).toLocaleDateString('fr-FR') }}</span></p>
          <!-- Même apparence que le visuel de référence, y compris en état
               propriétaire : toggle, cartes d'offres, note et lien restent
               affichés ; seuls les libellés changent (aucun paiement ni
               portail Stripe pour le propriétaire). -->
          <p v-if="!subInfo.isOwner && subInfo.subscription?.status === 'impaye'" :class="$style.error">Paiement en échec : régularisez via le portail Stripe pour conserver votre plan.</p>
          <div :class="$style.inline" role="group" aria-label="Périodicité">
            <button type="button" :data-active="period === 'mensuel'" @click="period = 'mensuel'">Mensuel</button>
            <button type="button" :data-active="period === 'annuel'" @click="period = 'annuel'">Annuel</button>
          </div>
          <div :class="$style.grid">
            <div v-for="p in subInfo.plans" :key="p.code" :class="[$style.plan, (preselectedPlan === p.code || (subInfo.isOwner && p.code === 'classe_pro')) && $style.planHot]">
              <h3>{{ p.name }}</h3><p :class="$style.big">{{ period === 'annuel' ? euros(p.priceYearlyCents) + '/an' : euros(p.priceMonthlyCents) + '/mois' }} TTC</p>
              <p>{{ euros(p.priceMonthlyCents) }} TTC/mois · {{ euros(p.priceYearlyCents) }} TTC/an<template v-if="p.code !== 'decouverte' && hasActivePaidSub && !isCurrentExact(p)"> · changement immédiat avec prorata, sans nouvel essai</template><template v-else-if="p.code !== 'decouverte' && subInfo.trialEligible"> · essai de {{ subInfo.trialDays }} jours (une seule fois)</template><template v-else-if="p.code !== 'decouverte' && !subInfo.isOwner && subInfo.trialDays > 0"> · essai unique déjà utilisé</template></p>
              <button v-if="subInfo.isOwner && p.code === 'classe_pro'" type="button" :class="$style.primary" disabled>Plan actuel — propriétaire</button>
              <button v-else-if="subInfo.isOwner" type="button" disabled>{{ p.code === 'decouverte' ? 'Gratuit' : 'Inclus' }}</button>
              <button v-else-if="p.code !== 'decouverte' && !isCurrentExact(p)" type="button" :class="$style.primary" :disabled="!subInfo.billingConfigured || !acceptTerms" @click="subscribe(p.code)">{{ hasActivePaidSub ? (p.code === subInfo.plan.code ? `Passer en ${period}` : `Changer pour ${p.name}`) : `Passer à ${p.name}` }}</button>
              <button v-else type="button" disabled>{{ p.code === subInfo.plan.code ? 'Plan actuel' : 'Gratuit' }}</button>
            </div>
          </div>
          <div v-if="pendingChange" :class="$style.changeConfirm" role="alertdialog" aria-label="Confirmer le changement de plan">
            <p>{{ pendingChangeText }}</p>
            <div :class="$style.inline">
              <button type="button" :class="$style.primary" @click="confirmChange">Confirmer le changement</button>
              <button type="button" @click="pendingChange = null">Annuler</button>
            </div>
          </div>
          <label v-if="!subInfo.isOwner" :class="$style.terms">
            <input v-model="acceptTerms" type="checkbox" />
            <span>J'accepte les <a href="/cgv" target="_blank" rel="noopener">conditions générales de vente et d'utilisation</a> et je demande l'exécution immédiate de l'abonnement en renonçant expressément à mon droit de rétractation pour ce contenu numérique (art. L221-28 du Code de la consommation).</span>
          </label>
          <p v-if="subInfo.isOwner" :class="$style.muted">Compte propriétaire : abonnement interne gratuit et sans limites — aucun paiement, aucune facture et aucun portail Stripe à gérer. Les tarifs ci-dessus sont ceux proposés à vos clients.</p>
          <p v-else-if="!subInfo.billingConfigured" :class="$style.muted">Paiement Stripe non configuré sur ce serveur : aucun prélèvement n’est possible pour le moment.</p>
          <p v-else :class="$style.muted">Prix TTC. Paiement hébergé par Stripe (mode test pendant la bêta) : aucune carte ne transite par ArduinoBlock Studio. Un abonnement en cours conserve son prix jusqu’à un changement d’offre : changer de plan ou de période met à jour le même abonnement avec effet immédiat et prorata (upgrade facturé, downgrade crédité), sans second abonnement ni nouvel essai. Facture légale émise via Abby après chaque paiement.{{ subInfo.billingDevMode ? ' Mode développement local : paiement simulé.' : '' }}</p>
          <button v-if="subInfo.isOwner" type="button" :class="$style.linkBtn" @click="tab = 'classes'">Gérer ma classe</button>
          <button v-else type="button" :class="$style.linkBtn" :disabled="!subInfo.billingConfigured" @click="openPortal">Gérer mon abonnement (portail Stripe)</button>
        </SaasCard>
        <SaasCard v-else-if="tab === 'invoices'" title="Mes factures">
          <ul :class="$style.list"><li v-for="i in invoices" :key="i.id"><strong>{{ i.kind === 'avoir' ? 'Avoir' : 'Facture' }} #{{ i.id }}</strong><span>{{ euros(i.amountCents) }} · {{ i.status }}</span><a v-if="i.abbyInvoiceId" :href="`/api/me/invoices/${i.id}/pdf`">PDF</a><span v-else>Facture en cours d’émission</span></li></ul>
          <p v-if="!invoices.length">Aucune facture pour le moment.</p>
        </SaasCard>
        <SaasCard v-else-if="tab === 'security'" title="Sécurité">
          <p>Double authentification (TOTP) : <strong>{{ session?.totpEnabled ? 'activée' : 'non activée' }}</strong></p>
          <template v-if="!session?.totpEnabled">
            <button v-if="!totp" type="button" :class="$style.primary" @click="enrollTotp">Activer la double authentification</button>
            <div v-else :class="$style.form">
              <img :src="totp.qrDataUrl" alt="QR code d’enrôlement TOTP" width="220" height="220" />
              <p>Scannez avec votre application d’authentification, ou saisissez la clé : <code>{{ totp.secret }}</code></p>
              <label>Code à 6 chiffres<input v-model="totpCode" inputmode="numeric" /></label>
              <button type="button" :class="$style.primary" @click="verifyTotp">Confirmer</button>
            </div>
          </template>
          <button v-else type="button" @click="disableTotp">Désactiver la double authentification</button>
          <p :class="$style.muted">Export de vos données : <a href="/api/me/export">télécharger en JSON</a>. La suppression du compte est disponible sur demande au support pendant la bêta.</p>
        </SaasCard>
        <SaasCard v-else-if="tab === 'preferences'" title="Préférences">
          <form :class="$style.form" @submit.prevent="saveProfile">
            <label>Thème<select v-model="profile.themePreference"><option value="systeme">Système</option><option value="clair">Clair</option><option value="sombre">Sombre</option></select></label>
            <button :class="$style.primary">Enregistrer</button>
          </form>
        </SaasCard>
        <SaasCard v-else-if="tab === 'help'" title="Aide / Support">
          <h3>Questions fréquentes</h3>
          <details><summary>Comment importer un sketch Arduino IDE ?</summary><p>Dans « Mes projets », bouton « Importer .ino / .hex » (Maker et Classe &amp; Pro). Le fichier .ino est converti en blocs ; un .hex externe peut être téléversé mais pas reconverti en blocs.</p></details>
          <details><summary>Mes élèves doivent-ils payer ?</summary><p>Non. En Classe &amp; Pro, vos élèves rejoignent votre classe avec le code d’invitation, sans carte bancaire.</p></details>
          <details><summary>Que deviennent mes projets si j’annule ?</summary><p>Vous gardez l’accès payant jusqu’à la fin de la période réglée, puis vous repassez en Découverte (3 projets cloud). Export .ino toujours possible.</p></details>
          <h3 style="margin-top:20px">Écrire au support</h3>
          <p>Documentation : <a href="/docs/">guides et référence des blocs</a>. Éditeur : <a href="/editor/">ouvrir l’éditeur</a> (droits de votre plan).</p>
        </SaasCard>
      </div>
    </div>
  </SaasShell>
</template>
<style module>
.layout { display: grid; grid-template-columns: 228px minmax(0, 1fr); gap: 24px; margin-top: 28px; align-items: start; }
.side { display: grid; gap: 6px; background: #0b1220; border: 1px solid #1e293b; border-radius: 12px; padding: 16px 12px; }
.side button { text-align: left; padding: 10px 11px; border-radius: 8px; color: #cbd5e1; font-weight: 600; font-size: 14.5px; min-height: 40px; }
.side button[data-active="true"] { background: rgba(20,184,166,.18); color: #5eead4; }
.sideLink { display: block; text-align: left; padding: 10px 11px; border-radius: 8px; color: #fbbf24; font-weight: 700; font-size: 14.5px; min-height: 40px; text-decoration: none; }
.sideLink:hover { background: rgba(251,191,36,.14); }
.content { display: grid; gap: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 20px; }
.big { font-size: 28px; font-weight: 800; color: #f1f5f9; }
.list { display: grid; gap: 10px; list-style: none; margin-top: 14px; }
.list li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border: 1px solid #1e293b; border-radius: 12px; background: #111a2e; padding: 13px 16px; }
.list span { color: #94a3b8; } .list a { color: #5eead4; margin-inline-start: auto; }
.inline { display: flex; gap: 10px; flex-wrap: wrap; }
.inline input, .form input, .form select { background: #0f172a; border: 1px solid #334155; border-radius: 10px; padding: 11px 14px; color: #e6f4f1; min-height: 46px; flex: 1; }
.form { display: grid; gap: 15px; margin-top: 8px; }
.formSection { display: grid; gap: 15px; border: 1px solid #1e293b; border-radius: 12px; padding: 16px 18px 18px; margin: 0; min-width: 0; }
.formSection legend { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: #64748b; font-weight: 700; padding: 0 6px; }
.formSection .muted { margin-top: 0; }
.form label { display: grid; gap: 6px; font-weight: 600; color: #cbd5e1; }
.primary { background: #00979d; color: #fff; font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; }
.linkBtn { color: #5eead4; text-decoration: underline; padding: 6px 0; }
.planHot { border: 2px solid #2dd4bf !important; box-shadow: 0 0 0 3px #2dd4bf33; }
.plan { border: 1px solid #1d5a55; border-radius: 14px; padding: 18px; display: grid; gap: 8px; }
.sideGroup { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: #64748b; margin: 16px 10px 8px; } .side button { width: 100%; } .hello { font-size: 24px; font-weight: 800; } .ghostBtn { border: 1px solid #334155; border-radius: 10px; padding: 11px 18px; min-height: 46px; display: inline-flex; align-items: center; color: #5eead4 !important; text-decoration: none; font-weight: 700; } .gauge { margin-bottom: 18px; } .gaugeHead { display: flex; justify-content: space-between; gap: 12px; font-size: 14.5px; margin-bottom: 7px; } .gaugeBar { height: 10px; border-radius: 999px; background: #1e293b; overflow: hidden; } .gaugeBar i { display: block; height: 100%; border-radius: 999px; background: #00979d; }
.muted { color: #94a3b8; margin-top: 14px; } .muted a, .content a { color: #5eead4; }
.error { color: #fca5a5; margin-top: 16px; } .info { color: #5eead4; margin-top: 16px; }
@media (max-width: 800px) { .layout { grid-template-columns: 1fr; } .side { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); } }
.changeConfirm{border:1px solid #2dd4bf;border-radius:12px;padding:16px;margin:16px 0;display:grid;gap:12px;line-height:1.55}
.terms{display:flex;gap:10px;align-items:flex-start;line-height:1.5;margin:14px 0}.terms input{margin-top:3px;width:18px;height:18px;flex:none}.terms a{text-decoration:underline}
</style>
