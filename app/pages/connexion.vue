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
  if (busy.value) return
  busy.value = true; error.value = ''
  clearNuxtData('dashboard-initial')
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
  <AuthLayout :title="mfaSession ? 'Code d’authentification' : 'Bon retour !'"
    :subtitle="mfaSession ? 'Saisissez le code de votre application d’authentification.' : 'Connectez-vous pour retrouver vos projets.'">
    <form @submit.prevent="submit">
      <template v-if="!mfaSession">
        <div>
          <label for="email">Adresse e-mail</label>
          <input id="email" v-model="email" type="email" required autocomplete="email" placeholder="vous@exemple.fr" />
        </div>
        <div>
          <label for="password">Mot de passe</label>
          <NuxtLink :to="forgotHref">Mot de passe oublié ?</NuxtLink>
          <input id="password" v-model="password" type="password" required autocomplete="current-password" placeholder="••••••••••" />
        </div>
      </template>
      <div v-else>
        <label for="code">Code à 6 chiffres</label>
        <input id="code" v-model="code" inputmode="numeric" required autocomplete="one-time-code" />
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <button :disabled="busy">{{ busy ? 'Connexion…' : 'Se connecter' }}</button>
    </form>
    <p>Pas encore de compte ? <NuxtLink :to="inscriptionHref">Créer un compte</NuxtLink></p>
  </AuthLayout>
</template>
