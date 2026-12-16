<script setup lang="ts">
import { ref } from 'vue'
useSeoMeta({ title: 'Confirmer votre email — ArduinoBlock Studio' })
const route = useRoute()
const email = ref(String(route.query.email ?? '')); const code = ref('')
const error = ref(''); const info = ref(''); const busy = ref(false)
async function submit() {
  busy.value = true; error.value = ''
  try {
    await $fetch('/api/auth/confirm', { method: 'POST', body: { email: email.value, code: code.value } })
    await navigateTo('/connexion')
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Confirmation impossible.' }
  finally { busy.value = false }
}
async function resend() {
  await $fetch('/api/auth/resend', { method: 'POST', body: { email: email.value } }).catch(() => {})
  info.value = 'Un nouveau code vient d’être envoyé.'
}
</script>
<template>
  <SaasShell title="Confirmez votre email" subtitle="Saisissez le code reçu par email pour activer votre compte.">
    <div :class="$style.wrap"><SaasCard title="Code de confirmation">
      <form :class="$style.form" @submit.prevent="submit">
        <label>Email<input v-model="email" type="email" required /></label>
        <label>Code<input v-model="code" inputmode="numeric" required autocomplete="one-time-code" /></label>
        <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
        <p v-if="info" :class="$style.info">{{ info }}</p>
        <button :class="$style.primary" :disabled="busy">Confirmer mon compte</button>
      </form>
      <p :class="$style.links"><button type="button" @click="resend">Renvoyer le code</button></p>
    </SaasCard></div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 460px; margin: 40px auto 0; }
.form { display: grid; gap: 16px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: #c9e8e2; }
.form input { background: #04121a; border: 1px solid #1d5a55; border-radius: 10px; padding: 12px 14px; color: #e6f4f1; min-height: 48px; }
.primary { background: #2dd4bf; color: #04211d; font-weight: 800; border-radius: 10px; padding: 13px; min-height: 50px; }
.error { color: #fca5a5; } .info { color: #5eead4; }
.links { margin-top: 18px; } .links button { color: #5eead4; text-decoration: underline; }
</style>
