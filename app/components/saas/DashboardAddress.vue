<script setup lang="ts">
import ui from '~/assets/css/dashboard.module.css'
import type { ADDRESS_FIELDS } from '#shared/saas/profile'

const props = defineProps<{ saving?: boolean }>()
const searching = ref(false)
const busy = computed(() => searching.value || props.saving === true)
watch(() => props.saving, saving => { if (saving) cancel() })
const profile = defineModel<Record<typeof ADDRESS_FIELDS[number], string>>({ required: true })
type Suggestion = { street: string, postal: string, city: string, exact: boolean }
const suggestions = ref<Suggestion[]>([])
const status = ref('')
let autoCity = ''
let autoPostal = ''
let timer: ReturnType<typeof setTimeout> | undefined
let pending: AbortController | undefined

function cancel() {
  searching.value = false
  clearTimeout(timer)
  pending?.abort()
  suggestions.value = []
  status.value = ''
}
onBeforeUnmount(cancel)
watch(profile, () => {
  cancel()
  autoCity = autoPostal = ''
})

function apply(match: Suggestion, mode: 'automatic' | 'selected') {
  cancel()
  const form = profile.value
  if (mode === 'selected') form.billingAddress = match.street
  if (!form.billingCity) form.billingCity = autoCity = match.city
  if (!form.billingPostalCode) form.billingPostalCode = autoPostal = match.postal
  status.value = mode === 'selected' ? 'Adresse sélectionnée.' : 'Ville et code postal complétés.'
}

function search(streetChanged = false) {
  cancel()
  const form = profile.value
  if (streetChanged && autoCity && form.billingCity === autoCity) form.billingCity = ''
  if (streetChanged && autoPostal && form.billingPostalCode === autoPostal) form.billingPostalCode = ''
  if (streetChanged) autoCity = autoPostal = ''
  const street = form.billingAddress.trim()
  const city = form.billingCity
  const postal = form.billingPostalCode
  if (street.length < 5 || (city && postal)) return
  const request = new AbortController()
  pending = request
  timer = setTimeout(async () => {
    searching.value = true
    status.value = 'Recherche de l’adresse…'
    try {
      const results = await $fetch<Suggestion[]>('/api/me/address-suggestions', {
        method: 'POST', body: { street, city, postal }, signal: request.signal,
      })
      if (request.signal.aborted || profile.value !== form) return
      const first = results[0]
      if (first?.exact && results.every(r => r.city === first.city && r.postal === first.postal)) {
        apply(first, 'automatic')
        return
      }
      suggestions.value = results
      status.value = results.length ? 'Choisissez votre adresse.' : 'Précisez la ville ou le code postal.'
    } catch {
      if (!request.signal.aborted) status.value = 'Recherche indisponible. Saisissez la ville et le code postal.'
    } finally {
      if (pending === request) searching.value = false
    }
  }, 450)
}
</script>

<template>
  <label :class="ui.field">Adresse de facturation
    <span :class="$style.control">
      <input v-model="profile.billingAddress" autocomplete="billing address-line1" placeholder="Numéro et rue" @input="search(true)" :aria-busy="busy" :readonly="saving" />
      <span v-if="busy" :class="$style.spinner" aria-hidden="true" />
    </span>
  </label>
  <label :class="ui.field">Complément d’adresse<input v-model="profile.billingAddressLine2" maxlength="190" autocomplete="billing address-line2" placeholder="Facultatif" /></label>
  <label :class="ui.field">Code postal
    <span :class="$style.control">
      <input v-model="profile.billingPostalCode" maxlength="20" autocomplete="billing postal-code" @input="autoPostal = ''; search()" :aria-busy="busy" :readonly="saving" />
      <span v-if="busy" :class="$style.spinner" aria-hidden="true" />
    </span>
  </label>
  <label :class="ui.field">Ville
    <span :class="$style.control">
      <input v-model="profile.billingCity" maxlength="100" autocomplete="billing address-level2" @input="autoCity = ''; search()" :aria-busy="busy" :readonly="saving" />
      <span v-if="busy" :class="$style.spinner" aria-hidden="true" />
    </span>
  </label>
  <label :class="ui.field">Région ou État<input v-model="profile.billingState" maxlength="100" autocomplete="billing address-level1" placeholder="Facultatif" /></label>
  <label :class="ui.field">Pays<input value="France" readonly /></label>
  <div v-if="status" :class="[$style.results, ui.muted]" role="status">
    {{ status }}
    <button v-for="match in suggestions" :key="match.street + match.postal + match.city" type="button" @click="apply(match, 'selected')">
      {{ match.street }} · {{ match.postal }} {{ match.city }}
    </button>
  </div>
</template>

<style module>
.control { display: block; position: relative; }
.control input[aria-busy="true"] { padding-inline-end: 2.5rem; }
.spinner {
  position: absolute;
  inset-inline-end: .8rem;
  top: 50%;
  margin-top: -9px;
  width: 18px;
  height: 18px;
  box-sizing: border-box;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  pointer-events: none;
  animation: rotate .75s linear infinite;
}
@keyframes rotate { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spinner { animation: none; } }

.results { grid-column: 1 / -1; display: grid; gap: .4rem; }
.results button { text-align: left; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: .5rem; padding: .65rem; cursor: pointer; }
.results button:hover { text-decoration: underline; }
</style>
