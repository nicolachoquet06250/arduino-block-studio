<script setup lang="ts">
import { useId } from 'vue'
import { useLocalAiReady } from '~/composables/useLocalAiReady'
import ui from '~/assets/css/dashboard.module.css'

const props = defineProps<{ scope: 'settings' | 'help', loading: boolean }>()
const query = defineModel<string>({ required: true })
const emit = defineEmits<{ local: [], gemini: [] }>()
const { engineChoice } = useLocalAiReady()
const inputId = useId()
const help = props.scope === 'help'
const example = help
  ? 'Donne-moi un exemple de câblage pour allumer une LED'
  : 'Ex. : activer la double authentification, changer mon thème…'

function submit() {
  if (!query.value.trim() || props.loading) return
  if (engineChoice.value === 'local') emit('local')
  if (engineChoice.value === 'gemini') emit('gemini')
}
</script>

<template>
  <div :class="[$style.search, help && $style.help]">
    <label :for="inputId" :class="help ? ui.title : $style.label">
      {{ help ? 'Rechercher dans l’aide' : 'Rechercher un réglage' }}
    </label>
    <div :class="$style.field">
      <span aria-hidden="true" :class="$style.icon">⌕</span>
      <input :id="inputId" v-model="query" type="search" autocomplete="off" :placeholder="example"
        :data-help-search-input="help || undefined" :data-settings-search-input="!help || undefined"
        @keydown.enter.prevent="submit" />
      <!-- L’exemple peut revenir à la ligne sur mobile, la saisie reste un champ de recherche natif. -->
      <span :class="$style.example" aria-hidden="true">{{ example }}</span>
    </div>
    <button v-if="query.trim() && engineChoice === 'local'" type="button" :class="[ui.primary, $style.run]"
      :disabled="loading" :data-help-ai-run="help || undefined" :data-settings-ai-run="!help || undefined" @click="submit">
      {{ loading ? 'Recherche par IA locale en cours…' : help ? 'Demander à l’IA locale' : 'Rechercher avec l’IA locale' }}
    </button>
    <button v-else-if="query.trim() && engineChoice === 'gemini'" type="button" :class="[ui.primary, $style.run]"
      :disabled="loading" :data-help-gemini-run="help || undefined" :data-settings-gemini-run="!help || undefined" @click="submit">
      {{ loading ? 'Gemini répond…' : help ? 'Demander à Gemini (repli)' : 'Rechercher avec Gemini (repli)' }}
    </button>
    <p v-if="!query.trim() && !help" :class="$style.hint">
      La recherche utilise les mots-clés. Si vous activez l’IA dans Préférences, l’IA locale répond en priorité et Gemini peut prendre le relais.
    </p>
    <p v-else :class="$style.note" role="status">
      <template v-if="engineChoice === 'off'">Recherche par IA désactivée dans les Préférences. La recherche par mots-clés reste disponible sans envoi de données.</template>
      <template v-else-if="engineChoice === 'checking'">Vérification de la disponibilité de l’IA locale…</template>
      <template v-else-if="engineChoice === 'local'">IA locale disponible : elle répond en priorité, entièrement dans votre navigateur, rien n’est envoyé.</template>
      <template v-else>IA locale indisponible dans ce navigateur : Gemini prend le relais. Votre demande est envoyée à notre serveur, qui la transmet à Google Gemini avec les extraits pertinents. La réponse s’affiche progressivement.</template>
    </p>
  </div>
</template>

<style module>
.search { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; line-height: 1.45; }
.help { gap: 14px; }
.label { font-size: 14px; font-weight: 700; }
.field {
  display: grid;
  grid-template-columns: 11px minmax(0, 1fr);
  column-gap: 8px;
  align-items: center;
  font-size: 13.5px;
  color: var(--saas-muted);
}
.icon { grid-area: 1 / 1; position: relative; margin-left: 15px; font-size: 16px; font-weight: 600; pointer-events: none; }
.field input {
  grid-area: 1 / 1 / 2 / -1;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 51px;
  background: var(--saas-input);
  border: 1px solid var(--saas-input-line);
  border-radius: 10px;
  padding: 0 14px 0 34px;
  color: var(--saas-fg);
  font: inherit;
}
.field input:focus-visible { outline: 2px solid var(--saas-link); outline-offset: 2px; }
.field input::placeholder { color: transparent; }
.example { grid-area: 1 / 2; padding: 14px 15px; line-height: 20px; pointer-events: none; }
.field input:not(:placeholder-shown) + .example { visibility: hidden; }
.search .run {
  justify-self: start;
  min-width: min(260px, 100%);
  background: var(--accent);
  color: var(--on-cta);
  padding: 11px 18px;
  min-height: 42px;
  border-radius: 10px;
}
.search .run:hover:not(:disabled) { background: light-dark(#0f766e, #5eead4); }
.help .run { min-width: min(240px, 100%); }
.hint { color: var(--saas-muted); font-size: 12px; }
.note { color: var(--saas-muted); font-size: 12.5px; }
@media (max-width: 800px) {
  .search .run { width: 100%; }
  .field input { font-size: 16px; }
}
</style>
