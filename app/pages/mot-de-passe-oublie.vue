<script setup lang="ts">
import { ref } from 'vue'
import { authPathWithRedirect, planQuerySuffix } from '#shared/saas/authRedirect'
const route = useRoute()
useSeoMeta({ title: 'Mot de passe oublié — ArduinoBlock Studio' })
const email = ref(''); const code = ref(''); const password = ref('')
const step = ref(1); const error = ref(''); const busy = ref(false)
async function submit() {
  busy.value = true; error.value = ''
  try {
    if (step.value === 1) { await $fetch('/api/auth/forgot', { method: 'POST', body: { email: email.value } }); step.value = 2 }
    else { await $fetch('/api/auth/reset', { method: 'POST', body: { email: email.value, code: code.value, password: password.value } }); await navigateTo(authPathWithRedirect(`/connexion${planQuerySuffix(route.query, '?')}`, route.query.redirect)) }
  } catch (e: any) { error.value = e?.data?.statusMessage ?? 'Opération impossible, réessayez.' }
  finally { busy.value = false }
}
</script>
<template>
  <SaasShell public title="Mot de passe oublié" :subtitle="step === 1 ? 'Nous vous enverrons un code par email.' : 'Saisissez le code et votre nouveau mot de passe.'">
    <div :class="$style.wrap"><SaasCard :title="step === 1 ? 'Votre email' : 'Nouveau mot de passe'">
      <form :class="$style.form" @submit.prevent="submit">
        <label>Email<input v-model="email" type="email" required /></label>
        <template v-if="step === 2">
          <label>Code reçu<input v-model="code" inputmode="numeric" required autocomplete="one-time-code" /></label>
          <label>Nouveau mot de passe<input v-model="password" type="password" required autocomplete="new-password" /></label>
        </template>
        <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
        <button :class="$style.primary" :disabled="busy">{{ step === 1 ? 'Recevoir un code' : 'Réinitialiser' }}</button>
      </form>
    </SaasCard></div>
  </SaasShell>
</template>
<style module>
.wrap { max-width: 460px; margin: 40px auto 0; }
.form { display: grid; gap: 16px; }
.form label { display: grid; gap: 6px; font-weight: 600; color: var(--saas-label); }
.form input { background: var(--saas-input); border: 1px solid var(--saas-input-line); border-radius: 10px; padding: 12px 14px; color: var(--saas-fg); min-height: 48px; }
.primary { background: var(--saas-primary); color: var(--saas-on-primary); font-weight: 800; border-radius: 10px; padding: 13px; min-height: 50px; }
.error { color: var(--saas-error); }
</style>
