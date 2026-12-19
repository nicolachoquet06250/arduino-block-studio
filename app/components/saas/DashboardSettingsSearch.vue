<script setup lang="ts">
// Recherche dans les paramètres (demande Nicolas 2026-12-19, SPEC-83) :
// requête en langage naturel, navigation vers le réglage trouvé.
// IA locale uniquement si modèle téléchargé ET toggle activé ; repli
// propre sur la recherche par mots-clés du catalogue des réglages,
// toujours disponible. Section plate, jamais de carte imbriquée.
import { computed, ref } from 'vue'
import { SETTINGS_CATALOG } from '#shared/saas/settingsCatalog'
import { useLocalAiReady } from '~/composables/useLocalAiReady'
import {
  searchWithLocalAi,
  selectLocalAiCandidates,
  type LocalAiCandidate,
} from '~/services/localAiSearch'

const props = defineProps<{ availableTabs?: string[] }>()
const emit = defineEmits<{ navigate: [tab: string] }>()
const { enabled, state, ready } = useLocalAiReady()
const query = ref('')
const loading = ref(false)
const answer = ref('')
const error = ref('')
const aiResults = ref<LocalAiCandidate[]>([])
const searchedFor = ref('')

const entries = computed(() => SETTINGS_CATALOG
  .filter(entry => !props.availableTabs || props.availableTabs.includes(entry.tab))
  .map(entry => ({
    title: entry.title, sourcePath: entry.group, href: '', content: entry.content, tab: entry.tab,
  })))
const keywordResults = computed(() =>
  query.value.trim() ? selectLocalAiCandidates(entries.value, query.value, 5) : [])

async function runAiSearch() {
  const text = query.value.trim()
  if (!text || loading.value) return
  loading.value = true
  error.value = ''
  answer.value = ''
  aiResults.value = []
  searchedFor.value = text
  try {
    const candidates = selectLocalAiCandidates(entries.value, text, 6)
    if (!candidates.length) {
      error.value = 'Aucun réglage du dashboard ne semble correspondre à cette demande.'
      return
    }
    const result = await searchWithLocalAi(text, candidates, undefined,
      'les paramètres du dashboard ArduinoBlock Studio (profil, abonnement, factures, sécurité, préférences…)')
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
        @keydown.enter.prevent="ready && runAiSearch()" />
    </label>
    <button v-if="ready && query.trim()" type="button" :class="$style.aiButton"
      :disabled="loading" data-settings-ai-run @click="runAiSearch">
      {{ loading ? 'Recherche par IA locale en cours…' : 'Rechercher avec l’IA locale' }}
    </button>
    <p v-else-if="enabled && state !== 'checking' && query.trim()" :class="$style.note" role="status">
      IA locale activée dans les Préférences, mais modèle non prêt dans ce navigateur :
      recherche par mots-clés ci-dessous.
    </p>
    <div v-if="searchedFor === query.trim() && (answer || error)" :class="$style.result" data-settings-ai-result>
      <p :class="$style.caption">Réponse du modèle local (Gemini Nano, dans votre navigateur)</p>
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
.section { display: grid; gap: 12px; border-bottom: 1px solid var(--saas-line, #1e293b); padding-bottom: 20px; }
.field { display: grid; gap: 7px; }
.label { font-weight: 800; color: var(--saas-fg, #f1f5f9); }
.field input { background: var(--saas-input, #0f172a); border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 12px 15px; color: var(--saas-fg, #f1f5f9); min-height: 48px; font: inherit; }
.field input:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 2px; }
.aiButton { justify-self: start; background: transparent; border: 1px solid #2dd4bf; color: var(--saas-link, #5eead4); font-weight: 800; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.aiButton:disabled { opacity: .65; cursor: wait; }
.note { color: var(--saas-muted, #94a3b8); line-height: 1.6; }
.result { display: grid; gap: 8px; }
.caption { color: var(--saas-muted, #94a3b8); font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
.answer { color: var(--saas-fg, #f1f5f9); line-height: 1.65; white-space: pre-wrap; overflow-wrap:anywhere; }
.error { color: var(--saas-error, #fca5a5); line-height: 1.6; }
.links { display: flex; gap: 10px; flex-wrap: wrap; }
.link { background: #5eead4; color: #042f2e; font-weight: 800; border: 0; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.list { list-style: none; display: grid; }
.item { display: grid; gap: 3px; width: 100%; text-align: left; background: transparent; border: 0; border-bottom: 1px solid var(--saas-line, #1e293b); padding: 12px 4px; cursor: pointer; color: var(--saas-fg, #f1f5f9); font: inherit; }
.item span { color: var(--saas-muted, #94a3b8); line-height: 1.55; font-size: 14px; }
.item:hover strong { color: var(--saas-link, #5eead4); }
</style>
