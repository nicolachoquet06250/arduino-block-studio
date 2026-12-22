<script setup lang="ts">
import { nextTick, ref, useId, useTemplateRef } from 'vue'
import ui from '~/assets/css/dashboard.module.css'

const titleId = useId()
const errorId = useId()
const confirmation = useTemplateRef<HTMLInputElement>('confirmation')
const pending = ref(false)
const mismatch = ref(false)
const error = ref('')
const changed = ref(false)

function clearFeedback() {
  mismatch.value = false
  error.value = ''
  changed.value = false
}

async function changePassword(event: Event) {
  const form = event.currentTarget as HTMLFormElement
  if (pending.value || !form.reportValidity()) return
  clearFeedback()

  const fields = new FormData(form)
  const previous = String(fields.get('previous') ?? '')
  const proposed = String(fields.get('proposed') ?? '')
  if (proposed !== fields.get('confirmation')) {
    mismatch.value = true
    error.value = 'Les mots de passe ne correspondent pas.'
    await nextTick()
    confirmation.value?.focus()
    return
  }

  pending.value = true
  try {
    await $fetch('/api/auth/password', { method: 'POST', body: { previous, proposed } })
    form.reset()
    changed.value = true
  } catch (err) {
    const response = (err as { data?: { statusMessage?: string, data?: { code?: string } } })?.data
    error.value = response?.data?.code === 'NotAuthorizedException'
      ? 'Mot de passe actuel incorrect.'
      : response?.statusMessage || 'Impossible de modifier le mot de passe. Réessayez.'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <form :class="ui.panel" method="post" :aria-labelledby="titleId" :aria-busy="pending"
    @input="clearFeedback" @submit.prevent="changePassword">
    <div>
      <h3 :id="titleId" :class="ui.title">Mot de passe</h3>
      <p :class="ui.muted"><NuxtLink to="/mot-de-passe-oublie" :class="ui.link">Mot de passe oublié ?</NuxtLink></p>
    </div>
    <div :class="$style.fields">
      <label :class="ui.field">Mot de passe actuel
        <input type="password" name="previous" autocomplete="current-password" placeholder="••••••••••" required :disabled="pending" />
      </label>
      <label :class="ui.field">Nouveau mot de passe
        <input type="password" name="proposed" autocomplete="new-password" placeholder="12 caractères conseillés" required :disabled="pending" />
      </label>
      <label :class="ui.field">Confirmer
        <input ref="confirmation" type="password" name="confirmation" autocomplete="new-password" placeholder="••••••••••"
          required :disabled="pending" :aria-invalid="mismatch" :aria-describedby="mismatch ? errorId : undefined" />
      </label>
    </div>
    <p v-if="error" :id="errorId" :class="ui.error" role="alert">{{ error }}</p>
    <p v-else-if="changed" :class="ui.info" role="status">Mot de passe modifié.</p>
    <button type="submit" :class="[ui.primary, $style.submit]" :disabled="pending">
      {{ pending ? 'Modification en cours…' : 'Changer mon mot de passe' }}
    </button>
  </form>
</template>

<style module>
.fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.submit { justify-self: start; }
@media (max-width: 800px) {
  .fields { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .fields label + label { border-top: 1px solid var(--dash-divider); padding-top: 12px; }
  .fields input { padding-inline: 12px; border-color: var(--saas-line); border-radius: 10px; line-height: 20px; }
  .submit { justify-self: stretch; }
}
</style>
