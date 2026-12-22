<script setup lang="ts">
// Onglet Aide / Support redesigné (demande Nicolas 2026-12-18 :
// « trop brut et compacte, ça donne pas envie de lire ») : mise en
// page aérée, cartes de démarrage, FAQ en accordéons lisibles.
// Contenu réel uniquement : aucun délai, canal ou service promis
// qui n'existe pas (pas d'adresse support inventée). Le contenu vit
// dans shared/saas/helpContent.ts, source unique du panneau et du RAG.
import { computed, ref } from 'vue'
import { isInternalHref } from "~/services/internalLink"
import { HELP_FAQS } from '#shared/saas/helpContent'
import { HELP_AI_ENTRIES } from '#shared/saas/helpAiKnowledge'
import { helpAnswerSegments } from '#shared/saas/helpAnswerLinks'
import type { AiArtifact } from '#shared/saas/aiSearch'
import HelpAiArtifacts from '~/components/saas/HelpAiArtifacts.vue'
import { useLocalAiReady } from '~/composables/useLocalAiReady'
import {
  searchWithLocalAi,
  selectLocalAiCandidates,
  type LocalAiCandidate,
} from '~/services/localAiSearch'
import { searchWithGemini } from '~/services/geminiSearch'
const emit = defineEmits<{ navigate: [tab: string] }>()
const faqs = HELP_FAQS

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
const { engineChoice } = useLocalAiReady()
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
  <div :class="$style.wrap">
    <section :class="$style.search" data-help-search>
      <label :class="$style.searchField">
        <span>Rechercher dans l’aide</span>
        <span :class="$style.inputWrap">
          <span aria-hidden="true">⌕</span>
          <input v-model="query" type="search" autocomplete="off"
            placeholder="Ex. : comment allumer une LED ?"
            data-help-search-input
            @keydown.enter.prevent="engineChoice === 'local' ? runLocalAiSearch() : engineChoice === 'gemini' ? runGeminiSearch() : undefined" />
        </span>
      </label>
      <div v-if="query.trim() && (engineChoice === 'local' || engineChoice === 'gemini')" :class="$style.aiActions">
        <button v-if="engineChoice === 'local'" type="button" :class="$style.aiButton"
          :disabled="loading" data-help-ai-run @click="runLocalAiSearch">
          {{ loading ? 'Recherche par IA locale en cours…' : 'Demander à l’IA locale' }}
        </button>
        <button v-else type="button" :class="$style.aiButton"
          :disabled="loading" data-help-gemini-run @click="runGeminiSearch">
          {{ loading ? 'Gemini répond…' : 'Demander à Gemini (repli)' }}
        </button>
      </div>
      <p v-if="query.trim()" :class="$style.note" role="status">
        <template v-if="engineChoice === 'off'">Recherche par IA désactivée dans les Préférences : résultats par mots-clés ci-dessous, aucun envoi.</template>
        <template v-else-if="engineChoice === 'checking'">Vérification de la disponibilité de l’IA locale…</template>
        <template v-else-if="engineChoice === 'local'">IA locale disponible : elle répond en priorité, entièrement dans votre navigateur, rien n’est envoyé.</template>
        <template v-else>IA locale indisponible dans ce navigateur : Gemini prend le relais (toggle activé) — votre question est envoyée à notre serveur, qui la transmet à Google Gemini avec les extraits d’aide pertinents ; la réponse s’affiche progressivement.</template>
      </p>
      <div v-if="searchedFor === query.trim() && (answer || error)" :class="$style.result" data-help-ai-result>
        <p :class="$style.caption">{{ engine === 'gemini' ? 'Réponse de Gemini en repli (IA locale indisponible), fondée sur l’aide, le catalogue des blocs et le catalogue de câblage' : 'Réponse de l’IA locale, fondée sur l’aide, le catalogue des blocs et le catalogue de câblage' }}</p>
        <p v-if="answer" :class="$style.answer"><template v-for="(segment, index) in answerSegments" :key="index"><NuxtLink v-if="isInternalHref(segment.href)" :to="segment.href" :class="$style.docLink" data-help-doc-link>{{ segment.text }}</NuxtLink><a v-else-if="segment.href" :href="segment.href" :class="$style.docLink" data-help-doc-link>{{ segment.text }}</a><template v-else>{{ segment.text }}</template></template></p>
        <HelpAiArtifacts v-if="aiArtifacts.length" :artifacts="aiArtifacts" />
        <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
        <template v-if="aiSources.length">
          <p :class="$style.caption">Sources citées</p>
          <ul :class="$style.sources">
            <li v-for="source in aiSources" :key="source.title">
              <strong>{{ source.title }}</strong>
              <span> — {{ source.sourcePath }}</span>
              <button v-if="source.tab" type="button" :class="$style.sourceLink"
                @click="emit('navigate', source.tab)">Ouvrir →</button>
              <NuxtLink v-else-if="source.href && isInternalHref(source.href)" :to="source.href" :class="$style.sourceLink" data-help-source-link>{{ source.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</NuxtLink><a v-else-if="source.href" :href="source.href" :class="$style.sourceLink" data-help-source-link>{{ source.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</a>
            </li>
          </ul>
        </template>
      </div>
      <ul v-if="keywordResults.length" :class="$style.keywordList" data-help-keyword-results>
        <li v-for="result in keywordResults" :key="result.title">
          <strong>{{ result.title }}</strong>
          <span>{{ result.sourcePath }} — {{ result.excerpt }}</span>
          <button v-if="result.tab" type="button" :class="$style.sourceLink"
            @click="emit('navigate', result.tab)">Ouvrir →</button>
          <NuxtLink v-else-if="result.href && isInternalHref(result.href)" :to="result.href" :class="$style.sourceLink" data-help-keyword-link>{{ result.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</NuxtLink><a v-else-if="result.href" :href="result.href" :class="$style.sourceLink" data-help-keyword-link>{{ result.href.startsWith('/docs/') ? 'Ouvrir la documentation →' : 'Ouvrir →' }}</a>
        </li>
      </ul>
      <p v-else-if="query.trim()" :class="$style.note" role="status">
        Aucun contenu d’aide ne correspond à ces mots-clés.
      </p>
    </section>

    <header :class="$style.hero">
      <h2>Aide / Support</h2>
      <h3>Comment pouvons-nous vous aider ?</h3>
    </header>

    <div :class="$style.columns">
      <section :class="$style.questions" aria-label="Questions fréquentes">
        <h3 :class="$style.sectionTitle">Questions fréquentes</h3>
        <div :class="$style.faqs">
          <details v-for="(faq, index) in faqs" :key="faq.q" :open="index === 0" :class="$style.faq">
            <summary>{{ faq.q }}</summary>
            <p>{{ faq.a }}</p>
          </details>
        </div>
      </section>

      <section :class="$style.contact" aria-label="Contacter le support">
        <div>
          <h3>Vous ne trouvez pas votre réponse ?</h3>
          <p>Commencez par la documentation : la plupart des questions sur les blocs, le câblage et la compilation y sont traitées pas à pas. Pour votre compte, vos factures ou la suppression de vos données pendant la bêta, les réglages ci-dessus mènent directement au bon endroit.</p>
        </div>
        <div :class="$style.contactActions">
          <NuxtLink to="/docs/" :class="$style.primary">Consulter la documentation</NuxtLink>
          <button type="button" @click="emit('navigate', 'invoices')">Voir mes factures</button>
        </div>
      </section>
    </div>

    <section aria-label="Démarrage rapide">
      <h3 :class="$style.sectionTitle">Démarrage rapide</h3>
      <div :class="$style.grid">
        <NuxtLink to="/docs/" :class="$style.card">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
          </span>
          <strong>Documentation</strong>
          <span>Guides de démarrage et référence complète des blocs.</span>
          <em>Ouvrir les guides →</em>
        </NuxtLink>
        <NuxtLink to="/editor/" :class="$style.card">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
          </span>
          <strong>Éditeur de blocs</strong>
          <span>Créez, simulez et téléversez vos projets Arduino.</span>
          <em>Ouvrir l’éditeur →</em>
        </NuxtLink>
        <button type="button" :class="$style.card" @click="emit('navigate', 'subscription')">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
          </span>
          <strong>Abonnement &amp; factures</strong>
          <span>Votre plan, vos paiements et vos factures Abby.</span>
          <em>Voir mon abonnement →</em>
        </button>
        <button type="button" :class="$style.card" @click="emit('navigate', 'security')">
          <span :class="$style.icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
          </span>
          <strong>Sécurité &amp; données</strong>
          <span>Double authentification et export de vos données.</span>
          <em>Gérer la sécurité →</em>
        </button>
      </div>
    </section>
  </div>
</template>
<style module>

.wrap { display: grid; gap: var(--dash-gap); grid-template-columns: minmax(0, 1fr); }
.hero { display: grid; gap: 6px; }
.hero h2 { font-size: 30px; font-weight: 800; }
.hero h3 { color: var(--abs-muted); font-size: 14px; font-weight: 400; }
.sectionTitle { font-size: 17px; font-weight: 700; margin-bottom: 12px; }
.columns { display: grid; gap: var(--dash-gap); grid-template-columns: minmax(0, 1.33fr) minmax(0, 1fr); align-items: start; }
.search, .questions, .contact { padding: var(--dash-padding); border-radius: var(--abs-radius); background: var(--abs-surface); border: 1px solid var(--abs-line); }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.card { display: grid; gap: 9px; align-content: start; text-align: left; padding: 22px; border: 1px solid var(--saas-line, var(--abs-line)); border-radius: 16px; background: var(--saas-card, #111a2e); color: var(--saas-fg, var(--abs-text)); text-decoration: none; cursor: pointer; font: inherit; }
.card:hover { border-color: #2dd4bf; }
.card:focus-visible, .faq summary:focus-visible, .contactActions button:focus-visible, .primary:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 3px; }
.icon { display: inline-flex; align-items: center; justify-content: center; width: 50px; height: 50px; border-radius: 14px; background: rgba(20, 184, 166, .16); color: var(--saas-link, var(--abs-accent-soft)); }
.card strong { font-size: 17.5px; }
.card span { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; }
.card em { color: var(--saas-link, var(--abs-accent-soft)); font-style: normal; font-weight: 700; margin-top: 4px; }
.faq + .faq { border-top: 1px solid var(--abs-line); }
.faq summary { cursor: pointer; font-weight: 600; font-size: 14px; padding: 14px 0; }
.faq p { color: var(--abs-muted); font-size: 13px; padding-bottom: 16px; }
.contact { display: grid; gap: 16px; }
.contact h3 { font-size: 17px; margin-bottom: 10px; }
.contact p { color: var(--abs-muted); font-size: 13px; line-height: 1.5; }
.contactActions { display: grid; gap: 12px; justify-items: stretch; }
.primary { background: var(--abs-brand-strong); color: var(--abs-on-accent); font-weight: 600; border-radius: 10px; padding: 11px 20px; min-height: 42px; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; }
.contactActions button { border: 1px solid var(--saas-input-line, #334155); border-radius: 11px; padding: 13px 20px; min-height: 50px; background: transparent; color: var(--saas-label, var(--abs-line)); font-weight: 700; cursor: pointer; }
@media (max-width: 1040px) { .columns { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 760px) { .hero h2 { font-size: 24px; } }
.search { display: grid; gap: var(--dash-space); grid-template-columns: minmax(0, 1fr); }
.searchField { display: grid; gap: 12px; font-size: 17px; font-weight: 700; color: var(--saas-fg, var(--abs-text)); }
.searchField input { background: var(--saas-input, var(--abs-surface)); border: 1px solid var(--saas-input-line, #334155); border-radius: 10px; padding: 12px 15px; color: var(--saas-fg, var(--abs-text)); min-height: 51px; font-size: 13.5px; border-color: var(--dash-border); }
.inputWrap { position: relative; }
.inputWrap span { position: absolute; inset: 0 auto 0 15px; display: grid; align-items: center; font: 400 18px/1 var(--abs-font); color: var(--abs-muted); pointer-events: none; }
.searchField .inputWrap input { padding-left: 34px; }
.searchField input:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 2px; }
.aiActions { display: flex; gap: 10px; flex-wrap: wrap; }
.aiButton { justify-self: start; width: min(240px, 100%); background: var(--abs-teal-strong); color: white; border: 0; font-weight: 600; border-radius: 10px; padding: 11px 18px; min-height: 46px; cursor: pointer; }
.aiButton:disabled { opacity: .65; cursor: wait; }
.note { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; }
.result { display: grid; gap: 8px; }
.caption { color: var(--saas-muted, var(--abs-muted)); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; }
.answer { color: var(--saas-fg, var(--abs-text)); line-height: 1.5; font-size: 13.5px; white-space: pre-wrap; overflow-wrap: anywhere; max-width: 820px; }
.error { color: var(--saas-error, #fca5a5); line-height: 1.6; }
.sources { list-style: none; display: grid; gap: 8px; color: var(--saas-fg, var(--abs-text)); }
.sources span { color: var(--saas-muted, var(--abs-muted)); }
.docLink { color: var(--saas-link, var(--abs-accent-soft)); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.docLink:hover { filter: brightness(1.15); }
.docLink:focus-visible, .sourceLink:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 2px; }
.sourceLink { margin-left: 10px; background: transparent; border: 0; color: var(--saas-link, var(--abs-accent-soft)); font-weight: 800; cursor: pointer; text-decoration: underline; font: inherit; }
.keywordList { list-style: none; display: grid; }
.keywordList li { display: grid; gap: 3px; border-bottom: 1px solid var(--saas-line, var(--abs-line)); padding: 12px 4px; color: var(--saas-fg, var(--abs-text)); }
.keywordList .sourceLink { margin-left: 0; justify-self: start; }
.keywordList span { color: var(--saas-muted, var(--abs-muted)); line-height: 1.55; font-size: 14px; }
</style>
