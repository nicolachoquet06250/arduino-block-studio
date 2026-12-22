<script setup lang="ts">
// Préférences > Recherche par IA (demandes Nicolas 2026-12-19,
// SPEC-83 + SPEC-85) : section plate sous les cartes de thème (jamais
// de carte dans une carte). Bouton de téléchargement du modèle Chrome
// (LanguageModel / Gemini Nano) actif si le navigateur est compatible,
// désactivé sinon, avec un indicateur par critère (barre rouge/verte/
// grise). En dessous, toggle TOUJOURS activable (même sans modèle
// local téléchargé) : il commande la recherche IA — locale
// prioritaire si disponible, Gemini serveur en repli sinon, aucune
// IA si désactivé. Aucun téléchargement sans clic explicite.
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  LOCAL_AI_CHANGE_EVENT,
  LOCAL_AI_DOWNLOADABLE_STATUS,
  LOCAL_AI_NO_PROGRESS_MESSAGE,
  LOCAL_AI_NO_PROGRESS_TIMEOUT_MS,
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
// Absence de progression signalée par Chrome après un clic
// (demande Nicolas 2026-12-19) : message + bouton réessayer, jamais
// d'interface bloquée indéfiniment sur un create() silencieux.
const stalled = ref(false)
let downloadAttempt = 0
let downloadController: AbortController | null = null
let noProgressTimer: ReturnType<typeof setTimeout> | null = null
const signals = ref<LocalAiDeviceSignals>({})

const canDownload = computed(() => localAiCanDownload(state.value) && !downloading.value)
const canToggle = computed(() => localAiCanToggle(state.value))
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
    case 'downloadable': return LOCAL_AI_DOWNLOADABLE_STATUS
    case 'downloading': return 'Le modèle est en cours de téléchargement dans Chrome. Cliquez pour suivre sa progression.'
    case 'available': return 'Modèle prêt : la recherche par IA locale peut être activée ci-dessous.'
    default: return 'La vérification de compatibilité a échoué dans votre navigateur.'
  }
})

async function refresh() {
  state.value = await checkLocalAiState()
}

function clearNoProgressTimer() {
  if (noProgressTimer !== null) clearTimeout(noProgressTimer)
  noProgressTimer = null
}

/**
 * Watchdog d'absence de progression : réarmé à chaque progression
 * réellement signalée par Chrome (pourcentage en augmentation). S'il
 * expire, la tentative est annulée (AbortSignal passé à create()),
 * l'interface est débloquée et le message d'absence de progression
 * s'affiche avec un bouton réessayer. Une résolution tardive de la
 * tentative annulée est ignorée (numéro de tentative) : réessayer
 * relance un create() propre, qui aboutit immédiatement si le modèle
 * s'était en fait installé entre-temps.
 */
function armNoProgressTimer(attempt: number) {
  clearNoProgressTimer()
  noProgressTimer = setTimeout(() => {
    if (attempt !== downloadAttempt || !downloading.value) return
    downloadAttempt += 1
    downloadController?.abort()
    downloading.value = false
    stalled.value = true
  }, LOCAL_AI_NO_PROGRESS_TIMEOUT_MS)
}

async function download() {
  if (!canDownload.value) return
  const attempt = ++downloadAttempt
  const controller = new AbortController()
  downloadController = controller
  downloading.value = true
  stalled.value = false
  error.value = ''
  progress.value = 0
  armNoProgressTimer(attempt)
  try {
    const result = await downloadLocalAiModel((percent) => {
      if (attempt !== downloadAttempt) return
      if (percent > (progress.value ?? 0)) armNoProgressTimer(attempt)
      progress.value = percent
    }, undefined, controller.signal)
    if (attempt !== downloadAttempt) return
    state.value = result
    progress.value = 100
  } catch (e) {
    if (attempt !== downloadAttempt) return
    error.value = `Téléchargement du modèle impossible : ${e instanceof Error ? e.message : 'erreur du navigateur.'} Vérifiez votre connexion et l’espace libre, puis réessayez.`
    await refresh()
  } finally {
    if (attempt === downloadAttempt) {
      clearNoProgressTimer()
      downloading.value = false
    }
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

onUnmounted(() => {
  downloadAttempt += 1
  clearNoProgressTimer()
  downloadController?.abort()
})
</script>
<template>
  <section :class="$style.section" aria-labelledby="local-ai-title" data-local-ai-preference>
    <h3 id="local-ai-title" :class="$style.title">Recherche par IA</h3>
    <p :class="$style.text">
      Quand le toggle ci-dessous est activé, la recherche dans la documentation et les blocs,
      les réponses fondées sur le contenu Aide / Support et la recherche d’un réglage utilisent
      <strong>d’abord l’IA locale</strong> (modèle Gemini Nano intégré à Chrome, API
      <code>LanguageModel</code>) quand elle est disponible dans ce navigateur : la question et
      les extraits restent alors sur votre appareil. <strong>Si l’IA locale n’est pas
      disponible, Gemini côté serveur prend le relais</strong> : votre question et les extraits
      pertinents sont envoyés à notre serveur, qui les transmet à Google Gemini (clé API côté
      serveur uniquement). Toggle désactivé : aucune IA, recherche par mots-clés uniquement,
      disponible dans tous les cas. Le toggle reste toujours activable, même sans modèle local
      téléchargé.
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
    <div v-if="stalled" :class="$style.stalled" data-local-ai-stalled>
      <p :class="$style.error" role="alert">{{ LOCAL_AI_NO_PROGRESS_MESSAGE }}</p>
      <button type="button" :class="$style.download" :disabled="!canDownload"
        data-local-ai-retry @click="download">
        Réessayer le téléchargement
      </button>
    </div>
    <p v-if="error" :class="$style.error" role="alert" data-local-ai-error>{{ error }}</p>
    <label :class="$style.toggleRow">
      <span :class="$style.toggleText">
        <strong>Activer la recherche par IA</strong>
        <small>IA locale prioritaire si disponible, Gemini en repli sinon. Préférence enregistrée dans ce navigateur uniquement.</small>
      </span>
      <input type="checkbox" role="switch" :class="$style.switch" :checked="enabled"
        :disabled="!canToggle" aria-label="Activer la recherche par IA"
        data-local-ai-toggle @change="setEnabled(($event.target as HTMLInputElement).checked)" />
    </label>
  </section>
</template>
<style module>
.section { border: 1px solid var(--abs-line); padding: var(--dash-padding); background: var(--abs-surface); border-radius: var(--abs-radius); display: grid; gap: var(--dash-space); font-size: 13px; }
.title { font-size: 17px; font-weight: 700; color: var(--saas-fg, var(--abs-text)); }
.text { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; }
.text code { font-size: .92em; }
.status { color: var(--saas-label, var(--abs-line)); line-height: 1.6; }
.criteria { display: grid; gap: 14px; }
.criteriaIntro { color: var(--saas-muted, var(--abs-muted)); line-height: 1.6; }
.okText { color: light-dark(#15803d, #86efac); }
.koText { color: var(--abs-danger); }
.criteriaList { list-style: none; padding: 0; margin: 0; display: grid; gap: 18px; }
.criterion { display: grid; gap: 6px; }
.criterionHead { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; flex-wrap: wrap; color: var(--saas-fg, var(--abs-text)); }
.verdict { font-weight: 800; font-size: 13.5px; }
.verdict-ok { color: light-dark(#15803d, #86efac); }
.verdict-ko { color: var(--abs-danger); }
.verdict-unknown { color: var(--saas-muted, var(--abs-muted)); }
.bar { height: 12px; border-radius: 999px; background: var(--saas-line, var(--abs-surface-2)); overflow: hidden; }
.barUnknown { background: repeating-linear-gradient(45deg, var(--saas-line, var(--abs-surface-2)) 0 8px, transparent 8px 16px); border: 1px dashed var(--saas-input-line, #334155); }
.barFill { display: block; height: 100%; border-radius: 999px; }
.barFill-ok { background: var(--abs-success); }
.barFill-ko { background: var(--abs-danger); }
.barFill-unknown { background: var(--saas-muted, var(--abs-muted)); }
.criterionValue { color: var(--saas-label, var(--abs-line)); line-height: 1.55; }
.criterionDetail { color: var(--saas-muted, var(--abs-muted)); line-height: 1.55; font-size: 14px; }
.downloadRow { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.download { background: var(--abs-teal-strong); color: white; font-weight: 600; font-size: 14px; border: 0; border-radius: 10px; padding: 12px 22px; min-height: 48px; cursor: pointer; }
.download:hover:not(:disabled) { background: #00737a; }
.download:disabled { background: var(--saas-line, var(--abs-surface-2)); color: var(--saas-muted, var(--abs-muted)); cursor: not-allowed; }
.ready { color: var(--abs-accent-soft); font-weight: 800; }
.progressRow { display: flex; align-items: center; gap: 12px; color: var(--saas-label, var(--abs-line)); font-variant-numeric: tabular-nums; }
.progress { width: min(420px, 60%); height: 12px; accent-color: var(--abs-accent); }
.error { color: var(--saas-error, #fca5a5); line-height: 1.6; }
/* Bloc plat, jamais de carte dans une carte. */
.stalled { display: grid; gap: 12px; justify-items: start; }
.toggleRow { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding-top: 6px; cursor: pointer; }
.toggleDisabled { cursor: not-allowed; opacity: .65; }
.toggleText { display: grid; gap: 3px; color: var(--saas-fg, var(--abs-text)); }
.toggleText small { color: var(--saas-muted, var(--abs-muted)); font-size: 13.5px; }
.switch { appearance: none; flex: none; width: 56px; height: 32px; border-radius: 999px; border: 1px solid var(--saas-input-line, #334155); background: var(--saas-input, var(--abs-surface)); position: relative; cursor: inherit; margin: 0; }
.switch::after { content: ''; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: var(--saas-muted, var(--abs-muted)); transition: transform .16s ease, background .16s ease; }
.switch:checked { background: var(--abs-accent); border-color: var(--abs-accent-soft); }
.switch:checked::after { transform: translateX(24px); background: white; }
.switch:focus-visible { outline: 3px solid #2dd4bf; outline-offset: 3px; }
.switch:disabled { cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) { .switch::after { transition: none; } }
</style>
