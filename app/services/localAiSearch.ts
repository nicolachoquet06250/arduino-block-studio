// Service client de la recherche par IA locale (SPEC-83, ADR-0040).
// API Chrome LanguageModel (Prompt API) : tout se passe dans le
// navigateur, aucune requête serveur pour la recherche IA. Le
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

const FRENCH_TEXT = {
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
): Promise<LocalAiAvailability> {
  if (!api) throw new Error('API LanguageModel absente de ce navigateur.')
  const session = await api.create({
    ...FRENCH_TEXT,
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

export interface LocalAiCandidate {
  title: string
  sourcePath: string
  href: string
  excerpt: string
  /** Onglet dashboard cible (aide / paramètres), quand il y en a un. */
  tab?: string
}
export interface LocalAiSearchResult {
  answer: string
  sources: LocalAiCandidate[]
}

const normalize = (value: string) =>
  value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const STOPWORDS = new Set(['avec', 'dans', 'des', 'est', 'etre', 'je', 'la', 'le', 'les', 'mes', 'mon', 'pour', 'que', 'qui', 'sur', 'une', 'veux', 'comment', 'puis', 'dois', 'faut', 'faire', 'the', 'and'])
const tokensOf = (query: string) => normalize(query).split(/[^a-z0-9]+/)
  .filter(token => token.length >= 3 && !STOPWORDS.has(token))
const wordsOf = (value: string) => normalize(value).split(/[^a-z0-9]+/).filter(Boolean)
const wordMatch = (words: string[], token: string) =>
  words.some(word => word === token || word.startsWith(token) || (token.length >= 5 && word.startsWith(token.slice(0, 5))))

/**
 * Présélection locale des extraits envoyés au modèle : le catalogue
 * documentation/blocs est déjà dans le navigateur, on score titre,
 * chemin et contenu, puis on borne le nombre et la taille des extraits
 * (fenêtre de contexte du petit modèle local). Aucun envoi serveur.
 */
export function selectLocalAiCandidates(
  entries: readonly { title: string, sourcePath: string, href: string, content: string, tab?: string }[],
  query: string,
  limit = 6,
): LocalAiCandidate[] {
  const tokens = tokensOf(query)
  if (!tokens.length) return []
  const scored = entries.map((entry) => {
    const titleWords = wordsOf(entry.title)
    const pathWords = wordsOf(entry.sourcePath)
    const contentWords = wordsOf(entry.content)
    let score = 0
    for (const token of tokens) {
      if (wordMatch(titleWords, token)) score += 8
      if (wordMatch(pathWords, token)) score += 4
      if (contentWords.includes(token)) score += 2
      // Racine grossière : « brancher » doit retrouver « branchement ».
      else if (wordMatch(contentWords, token)) score += 1
    }
    return { entry, score }
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, 'fr'))
  return scored.slice(0, limit).map(({ entry }) => ({
    title: entry.title,
    sourcePath: entry.sourcePath,
    href: entry.href,
    excerpt: excerptAround(entry.content, tokens),
    tab: entry.tab,
  }))
}

function excerptAround(content: string, tokens: string[], size = 700): string {
  const clean = content.replace(/[#>*`|-]+/g, ' ').replace(/\s+/g, ' ').trim()
  const normalized = normalize(clean)
  let index = -1
  for (const token of tokens) {
    const found = normalized.indexOf(token)
    if (found >= 0 && (index < 0 || found < index)) index = found
  }
  if (index < 0) return clean.slice(0, size)
  const start = Math.max(0, index - Math.floor(size / 3))
  return (start > 0 ? '… ' : '') + clean.slice(start, start + size)
}

/**
 * Réponse du modèle : JSON { answer, sources: [indices] }. Seuls les
 * indices d'extraits réellement fournis sont acceptés — le modèle ne
 * peut pas inventer une source, les liens affichés sont ceux du
 * catalogue. Toute réponse illisible lève une erreur (repli mots-clés).
 */
export function parseLocalAiAnswer(raw: string, candidates: readonly LocalAiCandidate[]): LocalAiSearchResult {
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Réponse du modèle local illisible.')
  let parsed: unknown
  try { parsed = JSON.parse(match[0]) } catch { throw new Error('Réponse du modèle local illisible.') }
  const answer = (parsed as { answer?: unknown }).answer
  const indices = (parsed as { sources?: unknown }).sources
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('Réponse du modèle local vide.')
  const sources: LocalAiCandidate[] = []
  if (Array.isArray(indices)) {
    for (const index of indices) {
      const candidate = typeof index === 'number' ? candidates[index] : undefined
      if (candidate && !sources.includes(candidate)) sources.push(candidate)
    }
  }
  return { answer: answer.trim(), sources }
}

export function buildLocalAiPrompt(query: string, candidates: readonly LocalAiCandidate[], context = 'la documentation ArduinoBlock Studio'): string {
  const excerpts = candidates.map((candidate, index) =>
    `[${index}] ${candidate.title}\n${candidate.excerpt}`).join('\n\n')
  return [
    `Tu aides à chercher dans ${context}.`,
    'Réponds en français, uniquement à partir des extraits ci-dessous, sans inventer de fait ni de source.',
    'Si les extraits ne permettent pas de répondre, dis-le clairement dans "answer" et mets "sources": [].',
    'Réponds uniquement avec un objet JSON de la forme {"answer": "…", "sources": [indices des extraits utilisés]}.',
    '',
    `Question : ${query}`,
    '',
    'Extraits :',
    excerpts,
  ].join('\n')
}

/** Recherche IA locale complète : session éphémère, prompt, fermeture. */
export async function searchWithLocalAi(
  query: string,
  candidates: readonly LocalAiCandidate[],
  api: LanguageModelApi | undefined = languageModelApi(),
  context?: string,
): Promise<LocalAiSearchResult> {
  if (!api) throw new Error('API LanguageModel absente de ce navigateur.')
  if (!candidates.length) throw new Error('Aucun extrait ne correspond à cette recherche.')
  const session = await api.create({ ...FRENCH_TEXT })
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 60_000)
    try {
      const raw = await session.prompt(buildLocalAiPrompt(query, candidates, context), { signal: controller.signal })
      return parseLocalAiAnswer(raw, candidates)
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
 * hardwareConcurrency, storage.estimate, WebGL), aucun envoi réseau.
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
  try {
    const estimate = await nav.storage?.estimate?.()
    if (estimate && typeof estimate.quota === 'number')
      signals.storageAvailableEstimateBytes = Math.max(0, estimate.quota - (estimate.usage ?? 0))
  } catch { /* estimation indisponible : critère non mesurable */ }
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
