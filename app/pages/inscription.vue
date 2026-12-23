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
  <AuthLayout registration title="Créer un compte" subtitle="Gratuit, sans carte bancaire.">
    <form @submit.prevent="submit">
      <div>
        <label for="name">Nom affiché</label>
        <small id="optional">Facultatif</small>
        <input id="name" v-model="name" autocomplete="name" placeholder="Camille" aria-describedby="optional" />
      </div>
      <div>
        <label for="email">Adresse e-mail</label>
        <input id="email" v-model="email" type="email" required autocomplete="email" placeholder="vous@exemple.fr" />
      </div>
      <div>
        <label for="password">Mot de passe</label>
        <input id="password" v-model="password" type="password" required autocomplete="new-password"
          placeholder="••••••••••" aria-describedby="requirements" />
        <small id="requirements">8 caractères minimum, dont une majuscule, une minuscule et un chiffre.</small>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <button :disabled="busy">{{ busy ? 'Création…' : 'Créer mon compte' }}</button>
    </form>
    <p>Déjà inscrit ? <NuxtLink :to="connexionHref">Se connecter</NuxtLink></p>
  </AuthLayout>
</template>
