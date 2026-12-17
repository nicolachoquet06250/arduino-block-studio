<script setup lang="ts">
import { onMounted, ref } from 'vue'
useSeoMeta({ title: 'Mon espace — ArduinoBlock Studio' })
const tab = ref('overview')
const session = ref<any>(null); const overview = ref<any>(null); const projects = ref<any[]>([])
const invoices = ref<any[]>([]); const subInfo = ref<any>(null); const classes = ref<any[]>([])
const error = ref(''); const info = ref('')
const newProject = ref(''); const newClass = ref(''); const period = ref<'mensuel' | 'annuel'>('mensuel')
const profile = ref<any>({})
const totp = ref<any>(null); const totpCode = ref('')
const tabs = [
  ['overview', 'Vue d’ensemble'], ['projects', 'Mes projets'], ['classes', 'Ma classe'],
  ['profile', 'Mon profil'], ['subscription', 'Mon abonnement'], ['invoices', 'Factures'],
  ['security', 'Sécurité'], ['preferences', 'Préférences'], ['help', 'Aide'],
] as const
async function load() {
  try {
    session.value = await $fetch('/api/auth/session')
    overview.value = await $fetch('/api/me/overview')
    profile.value = { ...overview.value.user }
    projects.value = (await $fetch<any>('/api/me/projects')).projects
    invoices.value = (await $fetch<any>('/api/me/invoices')).invoices
    subInfo.value = await $fetch('/api/me/subscription')
    if (subInfo.value.plan.classesEnabled) classes.value = (await $fetch<any>('/api/me/classes')).classes
  } catch (e: any) {
    if (e?.statusCode === 401 || e?.response?.status === 401) await navigateTo('/connexion')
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
async function subscribe(planCode: string) {
  try {
    const { url } = await $fetch<any>('/api/me/billing/checkout', { method: 'POST', body: { planCode, period: period.value } })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Paiement indisponible.' }
}
async function openPortal() {
  try {
    const { url } = await $fetch<any>('/api/me/billing/portal', { method: 'POST' })
    await navigateTo(url, { external: !url.startsWith('/') })
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Portail indisponible.' }
}
const euros = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
</script>
<template>
  <SaasShell title="Mon espace" :subtitle="session ? `${session.user.displayName} · Plan ${session.plan?.name}` : 'Chargement…'" :user-label="session?.user.email">
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
    <p v-if="info" :class="$style.info">{{ info }}</p>
    <div :class="$style.layout">
      <nav :class="$style.side" aria-label="Sections de mon espace">
        <button v-for="[key, label] in tabs" :key="key" type="button" :data-active="tab === key" @click="tab = key">{{ label }}</button>
      </nav>
      <div :class="$style.content">
        <template v-if="tab === 'overview' && overview">
          <div :class="$style.grid">
            <SaasCard title="Plan actuel"><p :class="$style.big">{{ overview.plan.name }}</p><p>{{ overview.isOwner ? 'propriétaire · interne gratuit · sans limites' : (overview.subscription?.status ?? 'actif') }}</p></SaasCard>
            <SaasCard title="Projets cloud"><p :class="$style.big">{{ overview.projectCount }}</p><p>{{ overview.plan.maxCloudProjects ? `sur ${overview.plan.maxCloudProjects}` : 'illimités' }}</p></SaasCard>
            <SaasCard title="Sécurité"><p :class="$style.big">{{ overview.totpEnabled ? '2FA active' : '2FA inactive' }}</p><button type="button" :class="$style.linkBtn" @click="tab = 'security'">Gérer</button></SaasCard>
          </div>
          <SaasCard title="Derniers projets">
            <ul :class="$style.list"><li v-for="p in overview.projects" :key="p.id"><strong>{{ p.name }}</strong><span>{{ p.description }}</span><a href="/editor/">Ouvrir</a></li></ul>
            <p v-if="!overview.projects.length">Aucun projet cloud pour le moment.</p>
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
            <label>Nom affiché<input v-model="profile.displayName" /></label>
            <label>Email<input :value="profile.email" disabled /></label>
            <label>Nom / raison sociale de facturation<input v-model="profile.billingName" /></label>
            <label>Adresse de facturation<input v-model="profile.billingAddress" /></label>
            <label>TVA intracommunautaire<input v-model="profile.billingVatNumber" /></label>
            <button :class="$style.primary">Enregistrer</button>
          </form>
        </SaasCard>
        <SaasCard v-else-if="tab === 'subscription' && subInfo" title="Mon abonnement">
          <p>Plan actuel : <strong>{{ subInfo.plan.name }}</strong> — {{ subInfo.isOwner ? 'propriétaire, abonnement interne gratuit, sans limites' : (subInfo.subscription?.status ?? 'actif') }}<span v-if="!subInfo.isOwner && subInfo.subscription?.currentPeriodEnd"> · période jusqu’au {{ new Date(subInfo.subscription.currentPeriodEnd).toLocaleDateString('fr-FR') }}</span></p>
          <template v-if="!subInfo.isOwner">
          <p v-if="subInfo.subscription?.status === 'impaye'" :class="$style.error">Paiement en échec : régularisez via le portail Stripe pour conserver votre plan.</p>
          <div :class="$style.inline" role="group" aria-label="Périodicité">
            <button type="button" :data-active="period === 'mensuel'" @click="period = 'mensuel'">Mensuel</button>
            <button type="button" :data-active="period === 'annuel'" @click="period = 'annuel'">Annuel −20 %</button>
          </div>
          <div :class="$style.grid">
            <div v-for="p in subInfo.plans" :key="p.code" :class="$style.plan">
              <h3>{{ p.name }}</h3><p :class="$style.big">{{ period === 'annuel' ? euros(p.priceYearlyCents) + '/an' : euros(p.priceMonthlyCents) + '/mois' }}</p>
              <p>{{ euros(p.priceMonthlyCents) }}/mois · {{ euros(p.priceYearlyCents) }}/an</p>
              <button v-if="p.code !== 'decouverte' && p.code !== subInfo.plan.code" type="button" :class="$style.primary" :disabled="!subInfo.billingConfigured" @click="subscribe(p.code)">Passer à {{ p.name }}</button>
              <button v-else type="button" disabled>{{ p.code === subInfo.plan.code ? 'Plan actuel' : 'Gratuit' }}</button>
            </div>
          </div>
          <p v-if="!subInfo.billingConfigured" :class="$style.muted">Paiement Stripe non configuré sur ce serveur : aucun prélèvement n’est possible pour le moment.</p>
          <p v-else :class="$style.muted">Paiement hébergé par Stripe (mode test pendant la bêta) : aucune carte ne transite par ArduinoBlock Studio. Facture légale émise via Abby après chaque paiement.{{ subInfo.billingDevMode ? ' Mode développement local : paiement simulé.' : '' }}</p>
          <button type="button" :class="$style.linkBtn" :disabled="!subInfo.billingConfigured" @click="openPortal">Gérer mon abonnement (portail Stripe)</button>
          </template>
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
        <SaasCard v-else-if="tab === 'help'" title="Aide">
          <p>Documentation : <a href="/docs/">guides et référence des blocs</a>.</p>
          <p>Éditeur gratuit, sans compte : <a href="/editor/">ouvrir l’éditeur</a>.</p>
        </SaasCard>
      </div>
    </div>
  </SaasShell>
</template>
<style module>
.layout { display: grid; grid-template-columns: 220px 1fr; gap: 24px; margin-top: 28px; align-items: start; }
.side { display: grid; gap: 6px; background: #07272e; border: 1px solid #123c3a; border-radius: 16px; padding: 12px; }
.side button { text-align: left; padding: 11px 14px; border-radius: 10px; color: #c9e8e2; font-weight: 600; min-height: 44px; }
.side button[data-active="true"] { background: #0d3f42; color: #5eead4; }
.content { display: grid; gap: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 20px; }
.big { font-size: 1.8rem; font-weight: 800; color: #5eead4; }
.list { display: grid; gap: 10px; list-style: none; margin-top: 14px; }
.list li { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; border: 1px solid #123c3a; border-radius: 12px; padding: 13px 16px; }
.list span { color: #9fc6bf; } .list a { color: #5eead4; margin-inline-start: auto; }
.inline { display: flex; gap: 10px; flex-wrap: wrap; }
.inline input, .form input, .form select { background: #04121a; border: 1px solid #1d5a55; border-radius: 10px; padding: 11px 14px; color: #e6f4f1; min-height: 46px; flex: 1; }
.form { display: grid; gap: 15px; margin-top: 8px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: #c9e8e2; }
.primary { background: #2dd4bf; color: #04211d; font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; }
.linkBtn { color: #5eead4; text-decoration: underline; padding: 6px 0; }
.plan { border: 1px solid #1d5a55; border-radius: 14px; padding: 18px; display: grid; gap: 8px; }
.muted { color: #9fc6bf; margin-top: 14px; } .muted a, .content a { color: #5eead4; }
.error { color: #fca5a5; margin-top: 16px; } .info { color: #5eead4; margin-top: 16px; }
@media (max-width: 800px) { .layout { grid-template-columns: 1fr; } .side { grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); } }
</style>
