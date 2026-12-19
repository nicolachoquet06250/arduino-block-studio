<script setup lang="ts">
// Préférences > Recherche par IA locale (demande Nicolas 2026-12-19,
// SPEC-83) : section plate sous les cartes de thème (jamais de carte
// dans une carte). Bouton de téléchargement du modèle Chrome
// (LanguageModel / Gemini Nano) actif si le navigateur est compatible,
// désactivé sinon, avec un indicateur par critère (barre rouge si le
// critère n'est pas OK, verte s'il est OK, grise sans verdict si le
// navigateur ne permet pas de le mesurer — demande Nicolas 2026-12-19) ;
// en dessous, toggle
// d'activation désactivé tant que le modèle n'est pas téléchargé.
// Aucun téléchargement sans clic explicite : au montage, seule
// availability() est appelée.
import { computed, onMounted, ref } from 'vue'
import {
  LOCAL_AI_CHANGE_EVENT,
  buildLocalAiCriteria,
  localAiCanDownload,
  localAiCanToggle,
  readLocalAiEnabled,
  writeLocalAiEnabled,
  type LocalAiCriterion,
  type LocalAiDeviceSignals,
  type LocalAiState,
} from '#shared/saas/localAiSearch'
import {
  checkLocalAiState,
  collectLocalAiDeviceSignals,
  downloadLocalAiModel,
} from '~/services/localAiSearch'

const state = ref<LocalAiState>('checking')
const enabled = ref(false)
const downloading = ref(false)
const progress = ref<number | null>(null)
const error = ref('')
const signals = ref<LocalAiDeviceSignals>({})

const canDownload = computed(() => localAiCanDownload(state.value) && !downloading.value)
const canToggle = computed(() => localAiCanToggle(state.value) && !downloading.value)
const incompatible = computed(() =>
  state.value === 'unsupported' || state.value === 'unavailable' || state.value === 'error')
const criteria = computed(() => buildLocalAiCriteria(signals.value))
// Aucun verdict global déduit des barres : GPU ou CPU est un OU, seul
// LanguageModel.availability() tranche. Si tout le mesurable est vert
// et que Chrome bloque quand même, le blocage vient d'un critère non
// mesurable (disque ou VRAM), sans qu'on puisse désigner lequel.
const measurableAllOk = computed(() => criteria.value
  .filter(criterion => criterion.kind !== 'unmeasurable')
  .every(criterion => criterion.status === 'ok'))
const criterionVerdict = (criterion: LocalAiCriterion) =>
  criterion.status === 'ok' ? 'Critère OK'
    : criterion.status === 'ko' ? 'Critère non rempli'
      : criterion.kind === 'unmeasurable' ? 'Non mesurable' : 'Non concluant'
const criterionKind = (criterion: LocalAiCriterion) =>
  criterion.kind === 'measured' ? 'Mesuré dans le navigateur'
    : criterion.kind === 'estimate' ? 'Estimation du navigateur' : 'Non mesurable'
const downloadLabel = computed(() =>
  state.value === 'available' ? 'Modèle téléchargé'
    : downloading.value || state.value === 'downloading' ? 'Téléchargement du modèle…'
      : 'Télécharger le modèle')
const statusText = computed(() => {
  switch (state.value) {
    case 'checking': return 'Vérification de la compatibilité de votre navigateur…'
    case 'unsupported': return 'Votre navigateur ne propose pas l’API LanguageModel : la recherche par IA locale n’y est pas disponible.'
    case 'unavailable': return 'Votre navigateur propose l’API LanguageModel, mais le modèle local ne peut pas fonctionner sur cet appareil. Chrome ne précise pas quelle contrainte bloque ; voici celles qu’il exige :'
    case 'downloadable': return 'Votre navigateur est compatible : le modèle Gemini Nano peut être téléchargé dans Chrome, puis la recherche fonctionnera entièrement sur votre appareil.'
    case 'downloading': return 'Le modèle est en cours de téléchargement dans Chrome. Cliquez pour suivre sa progression.'
    case 'available': return 'Modèle prêt : la recherche par IA locale peut être activée ci-dessous.'
    default: return 'La vérification de compatibilité a échoué dans votre navigateur.'
  }
})

async function refresh() {
  state.value = await checkLocalAiState()
}

async function download() {
  if (!canDownload.value) return
  downloading.value = true
  error.value = ''
  progress.value = 0
  try {
    state.value = await downloadLocalAiModel((percent) => { progress.value = percent })
    progress.value = 100
  } catch (e) {
    error.value = `Téléchargement du modèle impossible : ${e instanceof Error ? e.message : 'erreur du navigateur.'} Vérifiez votre connexion et l’espace libre, puis réessayez.`
    await refresh()
  } finally {
    downloading.value = false
  }
}

function setEnabled(value: boolean) {
  if (!canToggle.value) return
  enabled.value = value
  writeLocalAiEnabled(window.localStorage, value)
  window.dispatchEvent(new Event(LOCAL_AI_CHANGE_EVENT))
}

onMounted(async () => {
  enabled.value = readLocalAiEnabled(window.localStorage)
  // Signaux locaux pour les indicateurs, collectés sans aucun envoi réseau.
  collectLocalAiDeviceSignals().then(collected => { signals.value = collected }).catch(() => {})
  await refresh()
})
</script>
<template>
  <section :class="$style.section" aria-labelledby="local-ai-title" data-local-ai-preference>
    <h3 id="local-ai-title" :class="$style.title">Recherche par IA locale</h3>
    <p :class="$style.text">
      La recherche IA principale est <strong>Gemini côté serveur</strong> (bouton « Gemini »
      dans la documentation, l’aide et les paramètres) : votre question et les extraits
      pertinents sont envoyés à notre serveur, qui les transmet à Google Gemini ; la clé API
      reste côté serveur. L’IA locale ci-dessous est une alternative sans serveur : quand elle
      est activée, ces mêmes recherches peuvent utiliser le modèle Gemini Nano intégré à
      Chrome (API <code>LanguageModel</code>), la question et les extraits restent alors sur
      votre appareil. La recherche par mots-clés reste disponible dans tous les cas.
    </p>
    <p :class="$style.status" role="status" data-local-ai-status>{{ statusText }}</p>
    <div v-if="incompatible" :class="$style.criteria" data-local-ai-constraints>
      <p :class="$style.criteriaIntro">
        Indicateurs par critère exigé par Chrome : barre
        <strong :class="$style.okText">verte</strong> si le critère est OK,
        <strong :class="$style.koText">rouge</strong> s’il ne l’est pas,
        grise sans verdict quand le navigateur ne permet pas de le mesurer.
        Chrome ne dit pas quelle contrainte bloque : ces indicateurs sont
        mesurés ou estimés localement, ce n’est pas un diagnostic de Chrome.
        La voie GPU et la voie CPU (RAM + cœurs) sont des alternatives :
        aucun verdict global ne se déduit de ces barres, seul
        <code>LanguageModel.availability()</code> tranche.
      </p>
      <p v-if="measurableAllOk" :class="$style.criteriaIntro" data-local-ai-measurable-ok>
        Tous les critères mesurables sont au vert : le blocage vient donc
        d’un critère non mesurable dans le navigateur (espace disque libre
        ou VRAM), sans qu’il soit possible de désigner lequel.
      </p>
      <ul :class="$style.criteriaList">
        <li v-for="criterion in criteria" :key="criterion.id" :class="$style.criterion"
          :data-local-ai-criterion="criterion.id" :data-status="criterion.status"
          :data-kind="criterion.kind">
          <div :class="$style.criterionHead">
            <strong>{{ criterion.label }}</strong>
            <span :class="[$style.verdict, $style[`verdict-${criterion.status}`]]">
              {{ criterionVerdict(criterion) }}
            </span>
          </div>
          <div :class="[$style.bar, criterion.ratio === null && $style.barUnknown]"
            role="progressbar" :aria-label="`${criterion.label} : ${criterionVerdict(criterion)}`"
            aria-valuemin="0" aria-valuemax="100"
            :aria-valuenow="criterion.ratio === null ? undefined : Math.round(criterion.ratio * 100)"
            :data-local-ai-bar="criterion.id">
            <span v-if="criterion.ratio !== null"
              :class="[$style.barFill, $style[`barFill-${criterion.status}`]]"
              :style="{ width: `${Math.round(criterion.ratio * 100)}%` }" />
          </div>
          <p :class="$style.criterionValue">
            {{ criterion.valueLabel }} — exigé : {{ criterion.requirementLabel }}.
          </p>
          <p :class="$style.criterionDetail">
            <em>{{ criterionKind(criterion) }}.</em> {{ criterion.detail }}
          </p>
        </li>
      </ul>
      <p :class="$style.criteriaIntro">
        Autre contrainte officielle, non mesurable depuis une page web :
        une connexion illimitée ou non mesurée pour le téléchargement
        initial du modèle Gemini Nano.
      </p>
    </div>
    <div :class="$style.downloadRow">
      <button type="button" :class="$style.download" :disabled="!canDownload"
        data-local-ai-download @click="download">
        {{ downloadLabel }}
      </button>
      <span v-if="state === 'available'" :class="$style.ready" data-local-ai-ready>Modèle prêt</span>
    </div>
    <div v-if="downloading || progress !== null && state !== 'available'" :class="$style.progressRow">
      <progress :class="$style.progress" max="100" :value="progress ?? 0"
        aria-label="Progression du téléchargement du modèle" data-local-ai-progress />
      <span>{{ progress ?? 0 }} %</span>
    </div>
    <p v-if="error" :class="$style.error" role="alert" data-local-ai-error>{{ error }}</p>
    <label :class="[$style.toggleRow, !canToggle && $style.toggleDisabled]">
      <span :class="$style.toggleText">
        <strong>Activer la recherche par IA locale</strong>
        <small v-if="!canToggle">Disponible une fois le modèle téléchargé dans ce navigateur.</small>
        <small v-else>Préférence enregistrée dans ce navigateur uniquement.</small>
      </span>
      <input type="checkbox" role="switch" :class="$style.switch" :checked="enabled && canToggle"
        :disabled="!canToggle" aria-label="Activer la recherche par IA locale"
        data-local-ai-toggle @change="setEnabled(($event.target as HTMLInputElement).checked)" />
    </label>
  </section>
</template>
<style module>
.section { border-top: 1px solid var(--saas-line, #1e293b); padding-top: 26px; margin-top: 8px; display: grid; gap: 14px; }
.title { font-size: 22px; font-weight: 800; color: var(--saas-fg, #f1f5f9); }
.text { color: var(--saas-muted, #94a3b8); line-height: 1.6; max-width: 72ch; }
.text code { font-size: .92em; }
.status { color: var(--saas-label, #cbd5e1); line-height: 1.6; max-width: 72ch; }
.criteria { display: grid; gap: 14px; max-width: 78ch; }
.criteriaIntro { color: var(--saas-muted, #94a3b8); line-height: 1.6; }
.okText { color: #22c55e; }
.koText { color: #ef4444; }
.criteriaList { list-style: none; padding: 0; margin: 0; display: grid; gap: 18px; }
.criterion { display: grid; gap: 6px; }
.criterionHead { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; flex-wrap: wrap; color: var(--saas-fg, #f1f5f9); }
.verdict { font-weight: 800; font-size: 13.5px; }
.verdict-ok { color: #22c55e; }
.verdict-ko { color: #ef4444; }
.verdict-unknown { color: var(--saas-muted, #94a3b8); }
.bar { height: 12px; border-radius: 999px; background: var(--saas-line, #1e293b); overflow: hidden; }
.barUnknown { background: repeating-linear-gradient(45deg, var(--saas-line, #1e293b) 0 8px, transparent 8px 16px); border: 1px dashed var(--saas-input-line, #334155); }
.barFill { display: block; height: 100%; border-radius: 999px; }
.barFill-ok { background: #22c55e; }
.barFill-ko { background: #ef4444; }
.barFill-unknown { background: var(--saas-muted, #94a3b8); }
.criterionValue { color: var(--saas-label, #cbd5e1); line-height: 1.55; }
.criterionDetail { color: var(--saas-muted, #94a3b8); line-height: 1.55; font-size: 14px; }
.downloadRow { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.download { background: #5eead4; color: #042f2e; font-weight: 800; font-size: 15px; border: 0; border-radius: 10px; padding: 12px 22px; min-height: 48px; cursor: pointer; }
.download:hover:not(:disabled) { background: #2dd4bf; }
.download:disabled { background: var(--saas-line, #1e293b); color: var(--saas-muted, #94a3b8); cursor: not-allowed; }
.ready { color: #2dd4bf; font-weight: 800; }
.progressRow { display: flex; align-items: center; gap: 12px; color: var(--saas-label, #cbd5e1); font-variant-numeric: tabular-nums; }
.progress { width: min(420px, 70vw); height: 12px; accent-color: #14b8a6; }
.error { color: var(--saas-error, #fca5a5); line-height: 1.6; max-width: 72ch; }
.toggleRow { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding-top: 6px; cursor: pointer; max-width: 72ch; }
.toggleDisabled { cursor: not-allowed; opacity: .65; }
.toggleText { display: grid; gap: 3px; color: var(--saas-fg, #f1f5f9); }
.toggleText small { color: var(--saas-muted, #94a3b8); font-size: 13.5px; }
.switch { appearance: none; flex: none; width: 56px; height: 32px; border-radius: 999px; border: 1px solid var(--saas-input-line, #334155); background: var(--saas-input, #0f172a); position: relative; cursor: inherit; margin: 0; }
.switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: var(--saas-muted, #94a3b8); transition: transform .16s ease, background .16s ease; }
.switch:checked { background: #0f766e; border-color: #2dd4bf; }
.switch:checked::after { transform: translateX(24px); background: #5eead4; }
.switch:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 3px; }
.switch:disabled { cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) { .switch::after { transition: none; } }
</style>
