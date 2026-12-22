<script setup lang="ts">
// Recherche dans les paramètres (SPEC-83 + SPEC-85, règle Nicolas
// 2026-12-19) : IA locale prioritaire si disponible ; Gemini serveur
// uniquement en repli si IA locale indisponible ET toggle activé ;
// toggle désactivé = mots-clés, aucun appel Gemini. Section plate,
// jamais de carte imbriquée.
import { computed, ref } from 'vue'
import { SETTINGS_CATALOG } from '#shared/saas/settingsCatalog'
import { useLocalAiReady } from '~/composables/useLocalAiReady'
import {
  searchWithLocalAi,
  selectLocalAiCandidates,
  type LocalAiCandidate,
} from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'

const props = defineProps<{ availableTabs?: string[] }>()
const emit = defineEmits<{ navigate: [tab: string] }>()
const { engineChoice } = useLocalAiReady()
const query = ref('')
const loading = ref(false)
const answer = ref('')
const error = ref('')
const aiResults = ref<LocalAiCandidate[]>([])
const searchedFor = ref('')
const engine = ref<'gemini' | 'local' | ''>('')

const entries = computed(() => SETTINGS_CATALOG
  .filter(entry => !props.availableTabs || props.availableTabs.includes(entry.tab))
  .map(entry => ({
    title: entry.title, sourcePath: entry.group, href: '', content: entry.content, tab: entry.tab,
  })))
const keywordResults = computed(() =>
  query.value.trim() ? selectLocalAiCandidates(entries.value, query.value, 5) : [])

const noContext = 'Aucun réglage du dashboard ne semble correspondre à cette demande.'
async function runGeminiSearch() {
  const text = query.value.trim()
  if (!text || loading.value) return
  loading.value = true
  error.value = ''
  answer.value = ''
  aiResults.value = []
  searchedFor.value = text
  engine.value = 'gemini'
  try {
    const result = await searchWithGemini('settings', text, undefined,
      fragment => { answer.value += fragment })
    if (result.engine === 'none') { answer.value = ''; error.value = noContext; return }
    answer.value = result.answer
    // Ne proposer que des onglets réellement disponibles ici.
    aiResults.value = result.sources.filter(source =>
      source.tab && entries.value.some(entry => entry.tab === source.tab))
  } catch (e) {
    error.value = 'Recherche Gemini impossible : '
      + (e instanceof Error ? e.message : 'erreur du serveur.')
      + ' Les réglages trouvés par mots-clés ci-dessous restent utilisables.'
  } finally { loading.value = false }
}
async function runLocalAiSearch() {
  const text = query.value.trim()
  if (!text || loading.value) return
  loading.value = true
  error.value = ''
  answer.value = ''
  aiResults.value = []
  searchedFor.value = text
  engine.value = 'local'
  try {
    const candidates = selectLocalAiCandidates(entries.value, text, 6)
    if (!candidates.length) { error.value = noContext; return }
    const result = await searchWithLocalAi(text, candidates, undefined, 'settings')
    answer.value = result.answer
    aiResults.value = result.sources
  } catch (e) {
    error.value = 'Recherche par IA locale impossible : '
      + (e instanceof Error ? e.message : 'erreur du navigateur.')
      + ' Les réglages trouvés par mots-clés ci-dessous restent utilisables.'
  } finally { loading.value = false }
}
</script>
<template>
  <section :class="$style.section" data-settings-search>
    <label :class="$style.field">
      <span :class="$style.label">Rechercher un réglage</span>
      <input v-model="query" type="search" autocomplete="off"
        placeholder="Ex. : activer la double authentification, changer mon thème…"
        data-settings-search-input
        @keydown.enter.prevent="engineChoice === 'local' ? runLocalAiSearch() : engineChoice === 'gemini' ? runGeminiSearch() : undefined" />
    </label>
    <div v-if="query.trim() && (engineChoice === 'local' || engineChoice === 'gemini')" :class="$style.aiActions">
      <button v-if="engineChoice === 'local'" type="button" :class="$style.aiButton"
        :disabled="loading" data-settings-ai-run @click="runLocalAiSearch">
        {{ loading ? 'Recherche par IA locale en cours…' : 'Rechercher avec l’IA locale' }}
      </button>
      <button v-else type="button" :class="$style.aiButton"
        :disabled="loading" data-settings-gemini-run @click="runGeminiSearch">
        {{ loading ? 'Gemini répond…' : 'Rechercher avec Gemini (repli)' }}
      </button>
    </div>
    <div v-if="!query.trim() || engineChoice === 'off'" :class="$style.aiActions"><button type="button" :class="$style.aiButton" disabled>Rechercher avec l’IA locale</button></div><p v-if="query.trim()" :class="$style.note" role="status">
      <template v-if="engineChoice === 'off'">Recherche par IA désactivée dans les Préférences : réglages par mots-clés ci-dessous, aucun envoi.</template>
      <template v-else-if="engineChoice === 'checking'">Vérification de la disponibilité de l’IA locale…</template>
      <template v-else-if="engineChoice === 'local'">IA locale disponible : elle répond en priorité, entièrement dans votre navigateur, rien n’est envoyé.</template>
      <template v-else>IA locale indisponible dans ce navigateur : Gemini prend le relais (toggle activé) — votre demande est envoyée à notre serveur, qui la transmet à Google Gemini avec les extraits de réglages pertinents ; la réponse s’affiche progressivement.</template>
    </p>
    <div v-if="searchedFor === query.trim() && (answer || error)" :class="$style.result" data-settings-ai-result>
      <p :class="$style.caption">{{ engine === 'gemini' ? 'Réponse de Gemini en repli (IA locale indisponible)' : 'Réponse de l’IA locale (Gemini Nano, dans votre navigateur)' }}</p>
      <p v-if="answer" :class="$style.answer">{{ answer }}</p>
      <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
      <div v-if="aiResults.length" :class="$style.links">
        <button v-for="result in aiResults" :key="result.tab" type="button" :class="$style.link"
          @click="result.tab && emit('navigate', result.tab)">
          Ouvrir « {{ result.title }} » →
        </button>
      </div>
    </div>
    <ul v-if="keywordResults.length" :class="$style.list" data-settings-keyword-results>
      <li v-for="result in keywordResults" :key="result.tab">
        <button type="button" :class="$style.item" @click="result.tab && emit('navigate', result.tab)">
          <strong>{{ result.title }}</strong>
          <span>{{ result.sourcePath }} — {{ result.excerpt }}</span>
        </button>
      </li>
    </ul>
    <p v-else-if="query.trim()" :class="$style.note" role="status">
      Aucun réglage ne correspond à ces mots-clés.
    </p>
  </section>
</template>
<style module>
.section { display: grid; gap: 12px; border:none; padding-bottom: 20px; }
.field { display: grid; gap: 7px; }
.label { font-weight: 800; color: var(--saas-fg, var(--abs-text)); }
.field input { background: var(--saas-input, var(--abs-surface)); border:none; border-radius: 10px; padding: 12px 15px; color: var(--saas-fg, var(--abs-text)); min-height: 48px; font: inherit; }
.field input:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 2px; }
.aiActions { display: flex; gap: 10px; flex-wrap: wrap; }
.aiButton { justify-self: start; background: transparent; border:none; color: var(--saas-link, var(--abs-accent-soft)); font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.aiButton:disabled { opacity: .65; cursor: wait; }
.note { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; }
.result { display: grid; gap: 8px; }
.caption { color: var(--saas-muted, var(--abs-muted)); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
.answer { color: var(--saas-fg, var(--abs-text)); line-height: 1.65; white-space: pre-wrap; overflow-wrap:anywhere; }
.error { color: var(--saas-error, #fca5a5); line-height: 1.6; }
.links { display: flex; gap: 10px; flex-wrap: wrap; }
.link { background: var(--abs-accent-bg); color: #042f2e; font-weight: 800; border:none; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.list { list-style: none; display: grid; }
.item { display: grid; gap: 3px; width: 100%; text-align: left; background: transparent; border:none; border:none; padding: 12px 4px; cursor: pointer; color: var(--saas-fg, var(--abs-text)); font: inherit; }
.item span { color: var(--saas-muted, var(--abs-muted)); line-height: 1.55; font-size: 14px; }
.item:hover strong { color: var(--saas-link, var(--abs-accent-soft)); }
</style>
