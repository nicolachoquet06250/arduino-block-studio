<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { authPathWithRedirect, planQuerySuffix } from '#shared/saas/authRedirect'
import { redirectIfAlreadyConnected } from '~/composables/useConnectedAuthRedirect'
useSeoMeta({ title: 'Créer un compte — ArduinoBlock Studio' })
const route = useRoute()
const planSuffix = planQuerySuffix(route.query, '&')
const connexionHref = authPathWithRedirect(`/connexion${planQuerySuffix(route.query, '?')}`, route.query.redirect)
// Même logique que la connexion (SPEC-89) : déjà connecté, pas de
// formulaire d’inscription, redirection selon l’arrivée.
onMounted(() => { void redirectIfAlreadyConnected(route.query) })
const name = ref(''); const email = ref(''); const password = ref('')
const error = ref(''); const busy = ref(false)
async function submit() {
  busy.value = true; error.value = ''
  try {
    await $fetch('/api/auth/register', { method: 'POST', body: { name: name.value, email: email.value, password: password.value } })
    await navigateTo(authPathWithRedirect(`/confirmation?email=${encodeURIComponent(email.value)}${planSuffix}`, route.query.redirect))
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Inscription impossible, réessayez.' }
  finally { busy.value = false }
}
</script>
<template>
  <SaasShell public title="Créer un compte" subtitle="Gratuit pour commencer, sans carte bancaire.">
    <div :class="$style.wrap"><SaasCard title="Vos informations">
      <form :class="$style.form" @submit.prevent="submit">
        <label>Nom affiché<input v-model="name" autocomplete="name" /></label>
        <label>Email<input v-model="email" type="email" required autocomplete="email" /></label>
        <label>Mot de passe<input v-model="password" type="password" required autocomplete="new-password" />
          <small>8 caractères minimum, majuscule, minuscule et chiffre.</small></label>
        <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
        <button :class="$style.primary" :disabled="busy">{{ busy ? 'Création…' : 'Créer mon compte' }}</button>
      </form>
      <p :class="$style.links">Déjà inscrit ? <NuxtLink :to="connexionHref">Se connecter</NuxtLink></p>
    </SaasCard></div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 460px; margin: 40px auto 0; }
.form { display: grid; gap: 16px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label); }
.form small { color: var(--saas-muted); font-weight: 400; }
.form input { background: var(--saas-input); border: 1px solid var(--saas-input-line); border-radius: 10px; padding: 12px 14px; color: var(--saas-fg); min-height: 48px; }
.primary { background: var(--saas-primary); color: var(--saas-on-primary); font-weight: 800; border-radius: 10px; padding: 13px; min-height: 50px; }
.error { color: var(--saas-error); }
.links { margin-top: 18px; color: var(--saas-muted); } .links a { color: var(--saas-link); }
</style>
