// Service client de la recherche par IA locale (SPEC-83, ADR-0040) :
// prioritaire quand disponible ; Gemini serveur en repli (SPEC-85). API Chrome
// LanguageModel (Prompt API) : tout se passe dans le navigateur,
// aucune requête serveur pour cette recherche-ci. Le
// téléchargement du modèle n'est déclenché que par downloadLocalAiModel,
// appelée depuis un clic explicite (activation utilisateur exigée par
// Chrome quand availability() vaut « downloadable »/« downloading »).
import {
  isLocalAiAvailability,
  parseLocalAiUserAgent,
  type LocalAiAvailability,
  type LocalAiDeviceSignals,
  type LocalAiState,
} from '#shared/saas/localAiSearch'
import {
  buildAiMessages,
  parseAiAnswer,
  selectAiCandidates,
  type AiCandidate,
  type AiSearchResult,
  type AiUseCase,
} from '#shared/saas/aiSearch'

export interface LocalAiDownloadProgressEvent { loaded: number }
export interface LocalAiMonitor {
  addEventListener(type: 'downloadprogress', listener: (event: LocalAiDownloadProgressEvent) => void): void
}
export interface LocalAiSession {
  prompt(input: string, options?: { signal?: AbortSignal }): Promise<string>
  destroy(): void
}
export interface LocalAiCreateOptions {
  expectedInputs?: { type: 'text', languages: string[] }[]
  expectedOutputs?: { type: 'text', languages: string[] }[]
  initialPrompts?: { role: 'system', content: string }[]
  monitor?: (monitor: LocalAiMonitor) => void
  signal?: AbortSignal
}
export interface LanguageModelApi {
  availability(options?: LocalAiCreateOptions): Promise<unknown>
  create(options?: LocalAiCreateOptions): Promise<LocalAiSession>
}

export const FRENCH_TEXT = {
  expectedInputs: [{ type: 'text' as const, languages: ['fr'] }],
  expectedOutputs: [{ type: 'text' as const, languages: ['fr'] }],
}

/** L'API globale du navigateur, ou undefined si absente (autre navigateur, ancien Chrome…). */
export function languageModelApi(scope: Record<string, unknown> = globalThis as Record<string, unknown>): LanguageModelApi | undefined {
  const api = scope.LanguageModel as LanguageModelApi | undefined
  return api && typeof api.availability === 'function' && typeof api.create === 'function' ? api : undefined
}

/**
 * État du modèle sans jamais déclencher de téléchargement :
 * availability() seule, aucun create().
 */
export async function checkLocalAiState(api: LanguageModelApi | undefined = languageModelApi()): Promise<LocalAiState> {
  if (!api) return 'unsupported'
  try {
    const availability = await api.availability({ ...FRENCH_TEXT })
    return isLocalAiAvailability(availability) ? availability : 'unavailable'
  } catch {
    return 'error'
  }
}

/**
 * Télécharge le modèle (create() avec monitor/downloadprogress, geste
 * utilisateur requis) puis ferme la session : le modèle reste dans
 * Chrome, prêt pour les recherches. Renvoie la disponibilité revérifiée.
 */
export async function downloadLocalAiModel(
  onProgress: (percent: number) => void,
  api: LanguageModelApi | undefined = languageModelApi(),
  signal?: AbortSignal,
): Promise<LocalAiAvailability> {
  if (!api) throw new Error('API LanguageModel absente de ce navigateur.')
  const session = await api.create({
    ...FRENCH_TEXT,
    // Signal d'annulation : permet à l'interface de rendre la main si
    // Chrome ne signale aucune progression (watchdog des Préférences).
    ...(signal ? { signal } : {}),
    monitor(monitor) {
      monitor.addEventListener('downloadprogress', (event) => {
        const loaded = Number.isFinite(event.loaded) ? event.loaded : 0
        onProgress(Math.min(100, Math.max(0, Math.round(loaded * 100))))
      })
    },
  })
  session.destroy()
  const state = await checkLocalAiState(api)
  if (!isLocalAiAvailability(state)) throw new Error('Téléchargement terminé mais modèle non confirmé par le navigateur.')
  return state
}

// Socle partagé avec Gemini serveur (SPEC-85) : présélection, prompts
// par usage et validation des sources vivent dans shared/saas/aiSearch.ts.
export type LocalAiCandidate = AiCandidate
export type LocalAiSearchResult = AiSearchResult
export const selectLocalAiCandidates = selectAiCandidates
export const parseLocalAiAnswer = parseAiAnswer
export function buildLocalAiPrompt(query: string, candidates: readonly AiCandidate[], useCase: AiUseCase = 'documentation'): string {
  const { system, user } = buildAiMessages(useCase, query, candidates)
  return `${system}\n\n${user}`
}

/** Recherche IA locale complète : session éphémère, prompt, fermeture. */
export async function searchWithLocalAi(
  query: string,
  candidates: readonly AiCandidate[],
  api: LanguageModelApi | undefined = languageModelApi(),
  useCase: AiUseCase = 'documentation',
): Promise<AiSearchResult> {
  if (!api) throw new Error('API LanguageModel absente de ce navigateur.')
  if (!candidates.length) throw new Error('Aucun extrait ne correspond à cette recherche.')
  const session = await api.create({ ...FRENCH_TEXT })
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60_000)
    try {
      const raw = await session.prompt(buildLocalAiPrompt(query, candidates, useCase), { signal: controller.signal })
      return parseAiAnswer(raw, candidates, useCase, query)
    } finally { clearTimeout(timeout) }
  } finally { session.destroy() }
}

interface UserAgentDataLike {
  mobile?: boolean
  brands?: { brand: string, version: string }[]
  getHighEntropyValues?: (hints: string[]) => Promise<Record<string, unknown>>
}

/** Nom du GPU via WebGL quand le navigateur l'expose ; jamais la VRAM. */
function webglGpuName(): string | undefined {
  try {
    if (typeof WebGLRenderingContext === 'undefined') return undefined
    const canvas = document.createElement('canvas')
    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as
      WebGLRenderingContext | null
    if (!gl) return undefined
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = debug
      ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return typeof renderer === 'string' && renderer ? renderer : undefined
  } catch { return undefined }
}

/**
 * Signaux d'appareil pour les indicateurs d'incompatibilité : uniquement
 * des API navigateur locales (userAgentData, deviceMemory,
 * hardwareConcurrency, WebGL), aucun envoi réseau.
 * Chaque signal absent reste absent : le critère correspondant sera
 * affiché non mesurable plutôt qu'inventé.
 */
export async function collectLocalAiDeviceSignals(
  nav: Navigator = navigator,
): Promise<LocalAiDeviceSignals> {
  const signals = parseLocalAiUserAgent(nav.userAgent || '')
  const deviceMemory = (nav as Navigator & { deviceMemory?: number }).deviceMemory
  if (typeof deviceMemory === 'number' && deviceMemory > 0) signals.deviceMemoryGb = deviceMemory
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0)
    signals.hardwareConcurrency = nav.hardwareConcurrency
  // Volontairement aucun storage.estimate() : son quota artificiel
  // (Chrome 148) ne mesure pas l'espace disque libre, le critère disque
  // reste non mesurable plutôt que rouge en permanence.
  signals.gpuName = webglGpuName()

  const uaData = (nav as Navigator & { userAgentData?: UserAgentDataLike }).userAgentData
  if (uaData) {
    if (typeof uaData.mobile === 'boolean') signals.mobile = uaData.mobile
    try {
      const high = await uaData.getHighEntropyValues?.(
        ['platform', 'platformVersion', 'uaFullVersion', 'mobile'])
      const platform = typeof high?.platform === 'string' ? high.platform : ''
      const platformVersion = typeof high?.platformVersion === 'string' ? high.platformVersion : ''
      const fullVersion = typeof high?.uaFullVersion === 'string' ? high.uaFullVersion : ''
      const major = Number(fullVersion.split('.')[0])
      const isChrome = uaData.brands?.some(brand => brand.brand === 'Google Chrome')
      if (isChrome && major > 0) {
        signals.browserName = 'Chrome'
        signals.chromeVersion = major
      }
      if (typeof high?.mobile === 'boolean') signals.mobile = high.mobile
      if (platform === 'Windows') {
        // platformVersion >= 13 = Windows 11, sinon Windows 10 : les deux conviennent.
        signals.osLabel = Number(platformVersion.split('.')[0]) >= 13 ? 'Windows 11' : 'Windows 10'
        signals.osSupported = true
      } else if (platform === 'macOS') {
        const version = Number(platformVersion.split('.')[0])
        signals.osLabel = platformVersion ? `macOS ${platformVersion}` : 'macOS'
        if (version > 0) signals.osSupported = version >= 13
      } else if (platform === 'Linux') {
        signals.osLabel = 'Linux'
        signals.osSupported = true
      } else if (platform === 'Chrome OS') {
        const build = Number(platformVersion.split('.')[0])
        signals.osLabel = platformVersion ? `ChromeOS (plateforme ${platformVersion})` : 'ChromeOS'
        if (build > 0) signals.osSupported = build >= 16389
      } else if (platform === 'Android') {
        signals.osLabel = 'Android'
        signals.mobile = true
        signals.osSupported = false
      }
    } catch { /* repli user-agent déjà collecté */ }
  }
  if (signals.mobile) signals.osSupported = false
  return signals
}
