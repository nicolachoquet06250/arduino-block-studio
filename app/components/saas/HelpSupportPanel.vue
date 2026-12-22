<script setup lang="ts">
// Aide et recherche utilisent le même catalogue. Aucun service de tickets
// ni canal de contact supplémentaire n’est disponible dans le dashboard.
import { computed, ref } from 'vue'
import { isInternalHref } from '~/services/internalLink'
import { HELP_ENTRIES, HELP_FAQS } from '#shared/saas/helpContent'
import { HELP_AI_ENTRIES } from '#shared/saas/helpAiKnowledge'
import { helpAnswerSegments } from '#shared/saas/helpAnswerLinks'
import type { AiArtifact } from '#shared/saas/aiSearch'
import HelpAiArtifacts from '~/components/saas/HelpAiArtifacts.vue'
import DashboardPreferenceSearch from '~/components/saas/DashboardPreferenceSearch.vue'
import ui from '~/assets/css/dashboard.module.css'
import {
  searchWithLocalAi,
  selectLocalAiCandidates,
  type LocalAiCandidate,
} from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'
const emit = defineEmits<{ navigate: [tab: string] }>()
const shortcuts = HELP_ENTRIES.filter(entry => entry.section === 'Démarrage rapide')

// Recherche RAG Aide / Support (SPEC-83 + SPEC-85 + SPEC-87, règles
// Nicolas 2026-12-19) : IA locale prioritaire si disponible ; Gemini
// serveur uniquement en repli si IA locale indisponible ET toggle
// activé (question envoyée à notre serveur, extraits présélectionnés
// côté serveur, streaming) ; toggle désactivé = mots-clés, aucun
// appel Gemini. Uniquement ici (« Mais que dans la recherche dans
// l'aide »), l'IA peut aussi répondre sur les blocs/documentation et
// générer un exemple de câblage SVG ou un diagramme Mermaid, fondés
// sur le catalogue réel des blocs et du câblage (helpAiKnowledge.ts),
// sources citées ; hors contenu = dit. Paramètres, documentation et
// blocs restent cantonnés à leur rôle bridé, sans génération.
const query = ref('')
const loading = ref(false)
const answer = ref('')
const error = ref('')
const aiSources = ref<LocalAiCandidate[]>([])
const aiArtifacts = ref<AiArtifact[]>([])
const searchedFor = ref('')
const engine = ref<'gemini' | 'local' | ''>('')
const helpCandidates = HELP_AI_ENTRIES
const keywordResults = computed(() =>
  query.value.trim() ? selectLocalAiCandidates(helpCandidates, query.value, 5) : [])
// Lien direct documentation dans la réponse (Nicolas 2026-12-19) :
// quand une partie de la réponse pointe vers une page de
// documentation citée en source, la mention devient un lien direct
// vers cette page, en plus du reste (texte, artefacts, sources).
// Liens du catalogue réel uniquement (helpAnswerLinks.ts).
const answerSegments = computed(() => helpAnswerSegments(answer.value, aiSources.value))
const noContext = 'Le contenu d’aide, le catalogue des blocs et le catalogue de câblage ne couvrent pas cette question : aucune réponse inventée. Essayez la documentation ou reformulez.'
async function runGeminiSearch() {
  const text = query.value.trim()
  if (!text || loading.value) return
  loading.value = true
  error.value = ''
  answer.value = ''
  aiSources.value = []
  aiArtifacts.value = []
  searchedFor.value = text
  engine.value = 'gemini'
  try {
    const result = await searchWithGemini('help', text, undefined,
      fragment => { answer.value += fragment })
    if (result.engine === 'none') { answer.value = ''; error.value = noContext; return }
    answer.value = result.answer
    aiSources.value = result.sources
    aiArtifacts.value = result.artifacts ?? []
  } catch (e) {
    error.value = 'Recherche Gemini impossible : '
      + (e instanceof Error ? e.message : 'erreur du serveur.')
      + ' Les résultats par mots-clés ci-dessous restent utilisables.'
  } finally { loading.value = false }
}
async function runLocalAiSearch() {
  const text = query.value.trim()
  if (!text || loading.value) return
  loading.value = true
  error.value = ''
  answer.value = ''
  aiSources.value = []
  aiArtifacts.value = []
  searchedFor.value = text
  engine.value = 'local'
  try {
    const candidates = selectLocalAiCandidates(helpCandidates, text, 8)
    if (!candidates.length) { error.value = noContext; return }
    const result = await searchWithLocalAi(text, candidates, undefined, 'help')
    answer.value = result.answer
    aiSources.value = result.sources
    aiArtifacts.value = result.artifacts ?? []
  } catch (e) {
    error.value = 'Recherche par IA locale impossible : '
      + (e instanceof Error ? e.message : 'erreur du navigateur.')
      + ' Les résultats par mots-clés ci-dessous restent utilisables.'
  } finally { loading.value = false }
}
</script>
<template>
  <div :class="ui.stack">
    <section :class="[ui.panel, $style.search]" data-help-search>
      <DashboardPreferenceSearch v-model="query" scope="help" :loading="loading"
        @local="runLocalAiSearch" @gemini="runGeminiSearch" />
      <div v-if="searchedFor === query.trim() && (answer || error)" :class="$style.result" data-help-ai-result>
        <p :class="$style.caption">{{ engine === 'gemini' ? 'Réponse de Gemini en repli (IA locale indisponible), fondée sur l’aide, le catalogue des blocs et le catalogue de câblage' : 'Réponse de l’IA locale, fondée sur l’aide, le catalogue des blocs et le catalogue de câblage' }}</p>
        <p v-if="answer" :class="$style.answer"><template v-for="(segment, index) in answerSegments" :key="index"><NuxtLink v-if="isInternalHref(segment.href)" :to="segment.href" :class="$style.docLink" data-help-doc-link>{{ segment.text }}</NuxtLink><a v-else-if="segment.href" :href="segment.href" :class="$style.docLink" data-help-doc-link>{{ segment.text }}</a><template v-else>{{ segment.text }}</template></template></p>
        <HelpAiArtifacts v-if="aiArtifacts.length" :artifacts="aiArtifacts" />
        <p v-if="error" :class="ui.error" role="alert">{{ error }}</p>
        <template v-if="aiSources.length">
          <p :class="$style.caption">Sources citées</p>
          <ul :class="$style.sources">
            <li v-for="source in aiSources" :key="source.title">
              <strong>{{ source.title }}</strong>
              <span> — {{ source.sourcePath }}</span>
              <button v-if="source.tab" type="button" :class="ui.secondary"
                @click="emit('navigate', source.tab)">Ouvrir →</button>
              <NuxtLink v-else-if="source.href && isInternalHref(source.href)" :to="source.href" :class="ui.secondary" data-help-source-link>{{ source.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</NuxtLink><a v-else-if="source.href" :href="source.href" :class="ui.secondary" data-help-source-link>{{ source.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</a>
            </li>
          </ul>
        </template>
      </div>
      <ul v-if="keywordResults.length" :class="$style.keywordList" data-help-keyword-results>
        <li v-for="result in keywordResults" :key="result.title">
          <strong>{{ result.title }}</strong>
          <span>{{ result.sourcePath }} — {{ result.excerpt }}</span>
          <button v-if="result.tab" type="button" :class="ui.link"
            @click="emit('navigate', result.tab)">Ouvrir →</button>
          <NuxtLink v-else-if="result.href && isInternalHref(result.href)" :to="result.href" :class="ui.link" data-help-keyword-link>{{ result.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</NuxtLink><a v-else-if="result.href" :href="result.href" :class="ui.link" data-help-keyword-link>{{ result.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</a>
        </li>
      </ul>
      <p v-else-if="query.trim()" :class="ui.muted" role="status">
        Aucun contenu d’aide ne correspond à ces mots-clés.
      </p>
    </section>

    <header>
      <h2 :class="ui.pageTitle">Aide / Support</h2>
      <h3 :class="[ui.subtitle, $style.subtitle]">Comment pouvons-nous vous aider ?</h3>
    </header>
    <div :class="$style.columns">
      <section :class="ui.panel" aria-labelledby="faq-title">
        <div>
          <h3 id="faq-title" :class="ui.title">Questions fréquentes</h3>
          <p :class="ui.muted">Les réponses sans attendre</p>
        </div>
        <div>
          <details v-for="(faq, index) in HELP_FAQS" :key="faq.q" :class="$style.faq" :open="index === 0">
            <summary>{{ faq.q }}</summary>
            <p :class="ui.muted">{{ faq.a }}</p>
          </details>
        </div>
      </section>

      <div :class="ui.stack">
        <section :class="ui.panel" aria-labelledby="shortcuts-title">
          <h3 id="shortcuts-title" :class="ui.title">Démarrage rapide</h3>
          <ul :class="[ui.list, $style.shortcuts]">
            <li v-for="entry in shortcuts" :key="entry.id">
              <NuxtLink v-if="entry.href" :to="entry.href" :class="ui.link">{{ entry.title }} →</NuxtLink>
              <button v-else-if="entry.tab" type="button" :class="ui.link"
                @click="emit('navigate', entry.tab)">{{ entry.title }} →</button>
              <p :class="ui.muted">{{ entry.content }}</p>
            </li>
          </ul>
        </section>
        <section :class="ui.panel" aria-labelledby="resources-title">
          <h3 id="resources-title" :class="ui.title">Vous ne trouvez pas votre réponse ?</h3>
          <p :class="ui.muted">Consultez les guides sur les blocs, le câblage et la compilation ou retrouvez les factures de votre abonnement.</p>
          <div :class="[ui.actions, $style.actions]">
            <NuxtLink to="/docs/" :class="ui.primary">Consulter la documentation</NuxtLink>
            <button type="button" :class="ui.secondary" @click="emit('navigate', 'invoices')">Voir mes factures</button>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style module>
.search, .result {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  font-size: 13.5px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.caption { color: var(--saas-muted); font-weight: 600; font-size: 11px; text-transform: uppercase; }
.subtitle { font-weight: 400; }
.shortcuts > li { display: grid; justify-items: start; gap: 4px; }
.shortcuts > li:first-child { padding-top: 0; }
.shortcuts > li:last-child { padding-bottom: 0; }
.answer { white-space: pre-wrap; }
.docLink { color: var(--saas-link); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.sources, .keywordList { list-style: none; font-size: 12.5px; }
.sources li + li { margin-top: 14px; }
.sources li > :is(a, button) { display: flex; width: min(260px, 100%); margin-top: 8px; }
.keywordList li { display: grid; gap: 4px; justify-items: start; padding: 12px 0; border-top: 1px solid var(--saas-line); }
.keywordList span { color: var(--saas-muted); }
.columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 42%);
  gap: 24px;
  align-items: start;
}
.faq + .faq { border-top: 1px solid var(--saas-line); margin-top: 16px; padding-top: 16px; }
.faq summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  font-weight: 600;
  font-size: 15px;
  line-height: 1.4;
}
.faq summary::-webkit-details-marker { display: none; }
.faq summary::after { content: '+'; color: var(--saas-link); font-size: 18px; line-height: 1; }
.faq[open] summary::after { content: '−'; }
.faq p { margin-top: 16px; }
@media (max-width: 800px) {
  .columns { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .faq + .faq { margin-top: 12px; padding-top: 12px; }
  .faq summary { font-size: 14px; }
  .faq p { margin-top: 6px; }
  .sources li > :is(a, button) { width: 100%; }
  .actions > * { width: 100%; }
}
</style>
