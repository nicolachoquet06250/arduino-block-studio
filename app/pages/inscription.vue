<script setup lang="ts">
import { ref } from 'vue'
useSeoMeta({ title: 'Créer un compte — ArduinoBlock Studio' })
const name = ref(''); const email = ref(''); const password = ref('')
const error = ref(''); const busy = ref(false)
async function submit() {
  busy.value = true; error.value = ''
  try {
    await $fetch('/api/auth/register', { method: 'POST', body: { name: name.value, email: email.value, password: password.value } })
    await navigateTo(`/confirmation?email=${encodeURIComponent(email.value)}`)
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Inscription impossible, réessayez.' }
  finally { busy.value = false }
}
</script>
<template>
  <SaasShell title="Créer un compte" subtitle="Gratuit pour commencer, sans carte bancaire.">
    <div :class="$style.wrap"><SaasCard title="Vos informations">
      <form :class="$style.form" @submit.prevent="submit">
        <label>Nom affiché<input v-model="name" autocomplete="name" /></label>
        <label>Email<input v-model="email" type="email" required autocomplete="email" /></label>
        <label>Mot de passe<input v-model="password" type="password" required autocomplete="new-password" />
          <small>8 caractères minimum, majuscule, minuscule et chiffre.</small></label>
        <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
        <button :class="$style.primary" :disabled="busy">{{ busy ? 'Création…' : 'Créer mon compte' }}</button>
      </form>
      <p :class="$style.links">Déjà inscrit ? <a href="/connexion">Se connecter</a></p>
    </SaasCard></div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 460px; margin: 40px auto 0; }
.form { display: grid; gap: 16px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: #c9e8e2; }
.form small { color: #9fc6bf; font-weight: 400; }
.form input { background: #04121a; border: 1px solid #1d5a55; border-radius: 10px; padding: 12px 14px; color: #e6f4f1; min-height: 48px; }
.primary { background: #2dd4bf; color: #04211d; font-weight: 800; border-radius: 10px; padding: 13px; min-height: 50px; }
.error { color: #fca5a5; }
.links { margin-top: 18px; color: #9fc6bf; } .links a { color: #5eead4; }
</style>
