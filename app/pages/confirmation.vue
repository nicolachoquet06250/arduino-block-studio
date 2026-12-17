<script setup lang="ts">
import { ref } from 'vue'
useSeoMeta({ title: 'Confirmer votre email — ArduinoBlock Studio' })
const route = useRoute()
const email = ref(String(route.query.email ?? ''))
const planSuffix = ['maker', 'classe_pro'].includes(String(route.query.plan)) ? `?plan=${route.query.plan}&periode=${route.query.periode === 'annuel' ? 'annuel' : 'mensuel'}` : ''; const code = ref('')
const error = ref(''); const info = ref(''); const busy = ref(false)
async function submit() {
  busy.value = true; error.value = ''
  try {
    await $fetch('/api/auth/confirm', { method: 'POST', body: { email: email.value, code: code.value } })
    await navigateTo(`/connexion${planSuffix}`)
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Confirmation impossible.' }
  finally { busy.value = false }
}
async function resend() {
  await $fetch('/api/auth/resend', { method: 'POST', body: { email: email.value } }).catch(() => {})
  info.value = 'Un nouveau code vient d’être envoyé.'
}
</script>
<template>
  <SaasShell public title="Confirmez votre email" subtitle="Saisissez le code reçu par email pour activer votre compte.">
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
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label); }
.form input { background: var(--saas-input); border: 1px solid var(--saas-input-line); border-radius: 10px; padding: 12px 14px; color: var(--saas-fg); min-height: 48px; }
.primary { background: var(--saas-primary); color: var(--saas-on-primary); font-weight: 800; border-radius: 10px; padding: 13px; min-height: 50px; }
.error { color: var(--saas-error); } .info { color: var(--saas-link); }
.links { margin-top: 18px; } .links button { color: var(--saas-link); text-decoration: underline; }
</style>
