<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { authPathWithRedirect, planQuerySuffix, safeAuthRedirect } from '#shared/saas/authRedirect'
import { redirectIfAlreadyConnected } from '~/composables/useConnectedAuthRedirect'
useSeoMeta({ title: 'Se connecter — ArduinoBlock Studio' })
const route = useRoute()
const planTarget = planQuerySuffix(route.query, '?') ? `/dashboard/abonnement${planQuerySuffix(route.query, '?')}` : '/dashboard/vue-ensemble'
const dashboardTarget = safeAuthRedirect(route.query.redirect, planTarget)
const inscriptionHref = authPathWithRedirect(`/inscription${planQuerySuffix(route.query, '?')}`, route.query.redirect)
const forgotHref = authPathWithRedirect(`/mot-de-passe-oublie${planQuerySuffix(route.query, '?')}`, route.query.redirect)
// Déjà connecté : pas de formulaire, redirection selon l’arrivée
// (destination explicite, page interne précédente, sinon home si le
// site vient d’être ouvert sur cette page — SPEC-89).
onMounted(() => { void redirectIfAlreadyConnected(route.query) })
const email = ref(''); const password = ref(''); const code = ref('')
const error = ref(''); const busy = ref(false); const mfaSession = ref('')
async function submit() {
  busy.value = true; error.value = ''
  try {
    if (mfaSession.value) {
      await $fetch('/api/auth/mfa', { method: 'POST', body: { email: email.value, session: mfaSession.value, code: code.value } })
      await navigateTo(dashboardTarget); return
    }
    const r: any = await $fetch('/api/auth/login', { method: 'POST', body: { email: email.value, password: password.value } })
    if (r.authenticated) await navigateTo(dashboardTarget)
    else if (r.challenge === 'mfa') mfaSession.value = r.session
    else error.value = 'Enrôlement MFA requis : contactez le propriétaire.'
  } catch (e: any) { error.value = e?.data?.statusMessage ?? e?.statusMessage ?? 'Connexion impossible, réessayez.' }
  finally { busy.value = false }
}
</script>
<template>
  <SaasShell public title="Se connecter" subtitle="Retrouvez vos projets cloud et votre abonnement.">
    <div :class="$style.wrap">
      <SaasCard :title="mfaSession ? 'Code d’authentification' : 'Bon retour'">
        <form :class="$style.form" @submit.prevent="submit">
          <template v-if="!mfaSession">
            <label>Email<input v-model="email" type="email" required autocomplete="email" /></label>
            <label>Mot de passe<input v-model="password" type="password" required autocomplete="current-password" /></label>
          </template>
          <label v-else>Code à 6 chiffres<input v-model="code" inputmode="numeric" required autocomplete="one-time-code" /></label>
          <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
          <button :class="$style.primary" :disabled="busy">{{ busy ? 'Connexion…' : 'Se connecter' }}</button>
        </form>
        <p :class="$style.links"><NuxtLink :to="inscriptionHref">Créer un compte</NuxtLink> · <NuxtLink :to="forgotHref">Mot de passe oublié</NuxtLink></p>
      </SaasCard>
    </div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 460px; margin: 40px auto 0; }
.form { display: grid; gap: 16px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label); }
.form input { background: var(--saas-input); border: 1px solid var(--saas-input-line); border-radius: 10px; padding: 12px 14px; color: var(--saas-fg); min-height: 48px; }
.primary { background: var(--saas-primary); color: var(--saas-on-primary); font-weight: 800; border-radius: 10px; padding: 13px; min-height: 50px; }
.primary:disabled { opacity: .6; }
.error { color: var(--saas-error); }
.links { margin-top: 18px; color: var(--saas-muted); }
.links a { color: var(--saas-link); }
</style>
