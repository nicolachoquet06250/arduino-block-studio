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
import DashboardIcon from '~/components/saas/DashboardIcon.vue'
import ui from '~/assets/css/dashboard.module.css'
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
    case 'unavailable': return 'Votre navigateur propose l’API LanguageModel, mais le modèle local ne peut pas fonctionner sur cet appareil. Chrome ne précise pas quelle contrainte bloque.'
    case 'downloadable': return LOCAL_AI_DOWNLOADABLE_STATUS
    case 'downloading': return 'Le modèle est en cours de téléchargement dans Chrome. Cliquez pour suivre sa progression.'
    case 'available': return 'Modèle prêt. Ce navigateur peut utiliser l’IA locale.'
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
    // Les recherches déjà montées doivent basculer du serveur au modèle installé.
    if (result === 'available') window.dispatchEvent(new Event(LOCAL_AI_CHANGE_EVENT))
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
  <section :class="[ui.panel, $style.section]" aria-labelledby="local-ai-title" data-local-ai-preference>
    <h3 id="local-ai-title" :class="ui.title">Recherche par IA</h3>
    <p :class="ui.muted">
      Une fois activée, la recherche dans la documentation, les blocs, l’aide et les réglages
      utilise d’abord l’IA locale (Gemini Nano intégré à Chrome). Votre question et les extraits
      restent alors sur votre appareil. Si l’IA locale est indisponible, Gemini côté serveur prend le relais.
      Notre serveur transmet votre question et les extraits pertinents à Google Gemini.
      Le toggle reste toujours activable, même sans modèle local téléchargé. Désactivez-le
      pour utiliser uniquement la recherche par mots-clés, sans aucun envoi.
    </p>
    <p :class="$style.status" role="status" data-local-ai-status>{{ statusText }}</p>
    <div :class="ui.actions">
      <button type="button" :class="[ui.primary, $style.download]" :disabled="!canDownload"
        data-local-ai-download @click="download">
        {{ downloadLabel }}
      </button>
      <span v-if="state === 'available'" :class="ui.success" data-local-ai-ready>Modèle prêt</span>
    </div>
    <div v-if="downloading || progress !== null && state !== 'available'" :class="$style.progressRow">
      <progress :class="$style.progress" max="100" :value="progress ?? 0"
        aria-label="Progression du téléchargement du modèle" data-local-ai-progress />
      <span>{{ progress ?? 0 }} %</span>
    </div>
    <div v-if="stalled" :class="$style.stalled" data-local-ai-stalled>
      <p :class="ui.error" role="alert">{{ LOCAL_AI_NO_PROGRESS_MESSAGE }}</p>
      <button type="button" :class="[ui.primary, $style.download]" :disabled="!canDownload"
        data-local-ai-retry @click="download">
        Réessayer le téléchargement
      </button>
    </div>
    <p v-if="error" :class="ui.error" role="alert" data-local-ai-error>{{ error }}</p>
    <div v-if="incompatible" :class="$style.criteria" data-local-ai-constraints>
      <p>
        La barre est verte si le critère est rempli, rouge dans le cas contraire et grise en l’absence de verdict.
        Ces mesures et estimations restent dans votre navigateur. Chrome peut utiliser le GPU ou le CPU.
        Seul <code>LanguageModel.availability()</code> détermine si le modèle est disponible.
      </p>
      <p v-if="measurableAllOk" data-local-ai-measurable-ok>
        Tous les critères mesurables sont au vert. Le blocage vient d’un critère non mesurable ici,
        comme l’espace disque libre ou la VRAM, sans qu’il soit possible de désigner lequel.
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
          <details :class="$style.criterionDetail">
            <summary>{{ criterion.valueLabel }} · Requis : {{ criterion.requirementLabel }}</summary>
            <p>{{ criterionKind(criterion) }}. {{ criterion.detail }}</p>
          </details>
        </li>
      </ul>
      <p>Le téléchargement initial demande aussi une connexion illimitée ou non mesurée, ce que le navigateur ne peut pas vérifier.</p>
    </div>
    <label :class="$style.toggleRow">
      <span :class="$style.toggleText">
        <strong>Activer la recherche par IA</strong>
        <small>IA locale prioritaire si disponible, Gemini en repli sinon. Préférence enregistrée dans ce navigateur uniquement.</small>
      </span>
      <span :class="$style.switch">
        <input type="checkbox" role="switch" :checked="enabled"
          :disabled="!canToggle" aria-label="Activer la recherche par IA"
          data-local-ai-toggle @change="setEnabled(($event.target as HTMLInputElement).checked)" />
        <DashboardIcon v-if="enabled" name="ai-on" mobile-name="mobile-ai-on" :width="52" :height="30" />
      </span>
    </label>
  </section>
</template>
<style module>
.section {
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.status { color: var(--saas-link); font-weight: 600; font-size: 13.5px; }
.section .download {
  background: var(--accent);
  color: var(--on-cta);
  min-width: min(240px, 100%);
  min-height: 42px;
  padding: 11px 18px;
  border-radius: 10px;
}
.section .download:hover:not(:disabled) { background: light-dark(#0f766e, #5eead4); }
.section .download:disabled { background: var(--saas-line); color: var(--saas-muted); opacity: 1; cursor: not-allowed; }
.progressRow { display: flex; align-items: center; gap: 12px; font-size: 13px; font-variant-numeric: tabular-nums; }
.progress { width: min(420px, 70%); height: 12px; accent-color: var(--dash-accent); }
.stalled { display: grid; gap: 12px; justify-items: start; }
.criteria, .criteriaList { display: grid; gap: 14px; list-style: none; color: var(--saas-muted); font-size: 12px; }
.criterion { display: grid; gap: 5px; }
.criterionHead { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
.criterionHead strong { color: var(--saas-fg); font-size: 13px; font-weight: 600; }
.verdict { font-weight: 600; }
.verdict-ok { color: light-dark(#15803d, #4ade80); }
.verdict-ko { color: var(--saas-error); }
.bar { height: 12px; border-radius: 999px; background: var(--saas-line); overflow: hidden; }
.barUnknown { border: 1px dashed var(--saas-muted); }
.barFill { display: block; height: 100%; border-radius: 999px; }
.barFill-ok { background: #22c55e; }
.barFill-ko { background: #ef4444; }
.barFill-unknown { background: var(--saas-muted); }
.criterionDetail { font-size: 11.5px; }
.criterionDetail summary { cursor: pointer; }
.criterionDetail p { margin-top: 5px; }
.toggleRow { display: flex; align-items: center; justify-content: space-between; gap: 18px; cursor: pointer; }
.toggleText { display: grid; gap: 3px; }
.toggleText strong { font-size: 14px; font-weight: 600; }
.toggleText small { color: var(--saas-muted); font-size: 12px; }
.switch { position: relative; flex: none; width: 52px; height: 30px; border-radius: 999px; }
.switch input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; opacity: 0; }
.switch:has(input:focus-visible) { outline: 2px solid var(--saas-link); outline-offset: 3px; }
.switch:has(input:not(:checked)) { background: var(--dash-border); }
.switch:has(input:not(:checked))::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: white;
  pointer-events: none;
}
@media (max-width: 800px) {
  .section .download { width: 100%; }
}
@media (forced-colors: active) {
  .switch input { opacity: 1; }
  .switch::after, .switch > :not(input) { display: none; }
}
</style>
