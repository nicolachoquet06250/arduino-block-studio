<script setup lang="ts">
// Recherche dans les paramètres (SPEC-83 + SPEC-85, règle Nicolas
// 2026-12-19) : IA locale prioritaire si disponible ; Gemini serveur
// uniquement en repli si IA locale indisponible ET toggle activé ;
// toggle désactivé = mots-clés, aucun appel Gemini. Section plate,
// jamais de carte imbriquée.
import { computed, ref } from 'vue'
import { SETTINGS_CATALOG } from '#shared/saas/settingsCatalog'
import DashboardPreferenceSearch from '~/components/saas/DashboardPreferenceSearch.vue'
import ui from '~/assets/css/dashboard.module.css'
import {
  searchWithLocalAi,
  selectLocalAiCandidates,
  type LocalAiCandidate,
} from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'

const props = defineProps<{ availableTabs?: string[] }>()
const emit = defineEmits<{ navigate: [tab: string] }>()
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
    <DashboardPreferenceSearch v-model="query" scope="settings" :loading="loading"
      @local="runLocalAiSearch" @gemini="runGeminiSearch" />
    <div v-if="searchedFor === query.trim() && (answer || error)" :class="$style.result" data-settings-ai-result>
      <p :class="$style.caption">{{ engine === 'gemini' ? 'Réponse de Gemini en repli (IA locale indisponible)' : 'Réponse de l’IA locale (Gemini Nano, dans votre navigateur)' }}</p>
      <p v-if="answer" :class="$style.answer">{{ answer }}</p>
      <p v-if="error" :class="ui.error" role="alert">{{ error }}</p>
      <div v-if="aiResults.length" :class="ui.actions">
        <button v-for="result in aiResults" :key="result.tab" type="button" :class="[ui.secondary, $style.link]"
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
    <p v-else-if="query.trim()" :class="ui.muted" role="status">
      Aucun réglage ne correspond à ces mots-clés.
    </p>
  </section>
</template>
<style module>
.section, .result { display: grid; gap: 8px; font-size: 13.5px; line-height: 1.45; overflow-wrap: anywhere; }
.caption { color: var(--saas-muted); font-size: 11px; font-weight: 600; text-transform: uppercase; }
.answer { white-space: pre-wrap; }
.result .link { min-width: min(220px, 100%); }
.list { list-style: none; }
.item {
  display: grid;
  gap: 3px;
  width: 100%;
  text-align: left;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--saas-line);
  padding: 12px 4px;
  color: var(--saas-fg);
  font: inherit;
  cursor: pointer;
}
.item span { color: var(--saas-muted); font-size: 12.5px; }
.item:hover strong { color: var(--saas-link); }
</style>
