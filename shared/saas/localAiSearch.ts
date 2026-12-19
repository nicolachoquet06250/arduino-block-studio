// Recherche par IA locale (demande Nicolas 2026-12-19) : API Chrome
// LanguageModel (Prompt API, Gemini Nano dans le navigateur).
// Sources officielles vérifiées le 2026-12-19 :
// https://developer.chrome.com/docs/ai/prompt-api
// https://developer.chrome.com/docs/ai/get-started
// Le modèle vit dans le navigateur de l'utilisateur : la préférence
// d'activation est donc locale à ce navigateur (localStorage), pas
// attachée au compte — un autre appareil peut ne pas avoir le modèle.
export const LOCAL_AI_STORAGE_KEY = 'arduino-block-studio.local-ai-search-enabled'
/**
 * Libellé exact demandé par Nicolas le 2026-12-19 pour l'état
 * « downloadable » au chargement : availability() prouve que le
 * navigateur prend en charge l'API, pas que le modèle pourra
 * effectivement s'installer (espace disque notamment) — Chrome ne
 * le vérifiera qu'au clic de téléchargement.
 */
export const LOCAL_AI_DOWNLOADABLE_STATUS =
  'Votre navigateur prend en charge l’IA locale. Chrome vérifiera si le modèle peut être installé.'
/**
 * Délai sans aucune progression signalée par Chrome (aucun événement
 * downloadprogress en augmentation) après un clic de téléchargement
 * avant d'afficher le message d'absence de progression et de rendre
 * la main à l'utilisateur (demande Nicolas 2026-12-19). 30 s : les
 * événements de progression normaux sont bien plus fréquents, et
 * l'interface ne reste jamais bloquée indéfiniment.
 */
export const LOCAL_AI_NO_PROGRESS_TIMEOUT_MS = 30_000
/** Message affiché quand Chrome ne signale aucune progression. */
export const LOCAL_AI_NO_PROGRESS_MESSAGE =
  'Chrome ne signale aucune progression du téléchargement du modèle. Vérifiez l’espace libre sur le volume de votre profil Chrome (au moins 22 Go libres sont exigés), puis réessayez.'
export const LOCAL_AI_CHANGE_EVENT = 'arduino-block-studio:local-ai-search-change'

/** États renvoyés par LanguageModel.availability() (documentation Chrome). */
export type LocalAiAvailability = 'unavailable' | 'downloadable' | 'downloading' | 'available'
/** État affiché : les 4 états Chrome + API absente + vérification + erreur. */
export type LocalAiState = 'checking' | 'unsupported' | LocalAiAvailability | 'error'

export const isLocalAiAvailability = (value: unknown): value is LocalAiAvailability =>
  value === 'unavailable' || value === 'downloadable' || value === 'downloading' || value === 'available'

/** Compatible = le navigateur peut télécharger ou a déjà le modèle. */
export const localAiCompatible = (state: LocalAiState): boolean =>
  state === 'downloadable' || state === 'downloading' || state === 'available'
/** Le bouton de téléchargement n'est actif que si un téléchargement a du sens. */
export const localAiCanDownload = (state: LocalAiState): boolean =>
  state === 'downloadable' || state === 'downloading'
/** Le toggle reste désactivé tant que le modèle n'est pas téléchargé. */
/** Toggle toujours activable (précision Nicolas 2026-12-19), même sans modèle local téléchargé : il commande aussi le repli Gemini. */
export const localAiCanToggle = (_state: LocalAiState): boolean => true

/**
 * Moteur IA selon la règle Nicolas 2026-12-19 : IA locale prioritaire
 * quand elle est disponible et utilisable ; Gemini uniquement en
 * repli si l'IA locale n'est pas disponible ET toggle activé ; toggle
 * désactivé = aucune IA (mots-clés). Pendant la vérification, aucun
 * moteur n'est choisi (pas de Gemini prématuré).
 */
export type AiEngineChoice = 'off' | 'checking' | 'local' | 'gemini'
export function resolveAiEngine(enabled: boolean, state: LocalAiState): AiEngineChoice {
  if (!enabled) return 'off'
  if (state === 'checking') return 'checking'
  return state === 'available' ? 'local' : 'gemini'
}

export const parseLocalAiEnabled = (value: string | null | undefined): boolean => value === 'true'

export function readLocalAiEnabled(storage: Pick<Storage, 'getItem'> | undefined): boolean {
  try { return parseLocalAiEnabled(storage?.getItem(LOCAL_AI_STORAGE_KEY)) } catch { return false }
}
export function writeLocalAiEnabled(storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined, enabled: boolean): void {
  try {
    if (enabled) storage?.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    else storage?.removeItem(LOCAL_AI_STORAGE_KEY)
  } catch { /* préférence valable pour la page courante */ }
}

/**
 * Contraintes officielles Chrome (Prompt API, pages ci-dessus, mises à
 * jour 2026-10-21 et 2026-12-02). L'API ne dit pas laquelle bloque :
 * availability() renvoie seulement « unavailable ». L'interface cite
 * donc ces contraintes comme explication générique honnête, jamais
 * comme un diagnostic de l'appareil de l'utilisateur.
 */
export const LOCAL_AI_CONSTRAINTS: readonly string[] = [
  'Chrome 148 ou plus récent sur ordinateur (la Prompt API y est disponible pour le web ; Android, iOS et ChromeOS hors Chromebook Plus ne sont pas pris en charge).',
  'Système : Windows 10 ou 11, macOS 13 ou plus récent, Linux, ou ChromeOS (plateforme 16389.0.0 ou plus récente) sur un Chromebook Plus.',
  'Au moins 22 Go d’espace libre sur le volume qui contient le profil Chrome (si l’espace libre passe sous 10 Go, Chrome retire le modèle).',
  'Matériel : GPU avec strictement plus de 4 Go de VRAM, ou CPU avec au moins 16 Go de RAM et 4 cœurs.',
  'Connexion illimitée ou non mesurée pour le téléchargement initial du modèle Gemini Nano.',
]

/**
 * Indicateurs d'incompatibilité par critère (demande Nicolas
 * 2026-12-19 : « les barres seront rouge ou verte selon si le critère
 * est OK ou non »). L'API LanguageModel ne donne ni la raison du blocage
 * ni l'espace disque libre réel : chaque critère distingue donc ce qui
 * est mesuré dans le navigateur, ce qui n'est qu'une estimation du
 * navigateur et ce qui n'est pas mesurable depuis une page web. Un
 * critère non mesurable ou non concluant n'a jamais de couleur de
 * verdict (ni rouge ni vert) et aucun chiffre n'est inventé.
 */
export type LocalAiCriterionStatus = 'ok' | 'ko' | 'unknown'
export type LocalAiCriterionKind = 'measured' | 'estimate' | 'unmeasurable'
export interface LocalAiCriterion {
  id: 'browser' | 'storage' | 'ram' | 'cores' | 'gpu'
  label: string
  status: LocalAiCriterionStatus
  kind: LocalAiCriterionKind
  /** Remplissage de la barre 0..1, null si rien de quantifiable. */
  ratio: number | null
  valueLabel: string
  requirementLabel: string
  detail: string
}

/** Signaux bruts collectés dans le navigateur (tous optionnels). */
export interface LocalAiDeviceSignals {
  browserName?: string
  chromeVersion?: number
  osLabel?: string
  /** undefined = système non identifiable de façon fiable. */
  osSupported?: boolean
  mobile?: boolean
  /** navigator.deviceMemory : palier approximatif (puissance de 2). */
  deviceMemoryGb?: number
  /** navigator.hardwareConcurrency : cœurs logiques déclarés. */
  hardwareConcurrency?: number
  /** Nom du GPU via WebGL si exposé ; la VRAM, elle, ne l'est jamais. */
  gpuName?: string
}

export const LOCAL_AI_REQUIRED_CHROME = 148
export const LOCAL_AI_REQUIRED_STORAGE_GB = 22
export const LOCAL_AI_REQUIRED_RAM_GB = 16
export const LOCAL_AI_REQUIRED_CORES = 4

const formatGb = (value: number) =>
  `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Go`
const clampRatio = (value: number) => Math.min(1, Math.max(0, value))

/**
 * Identification navigateur/système depuis le user-agent (repli quand
 * userAgentData est absent). Le user-agent Chrome est réduit : la
 * version macOS y est figée à 10.15.7, donc non concluante — seul
 * userAgentData (service client) peut la confirmer.
 */
export function parseLocalAiUserAgent(userAgent: string): LocalAiDeviceSignals {
  const ua = userAgent || ''
  const signals: LocalAiDeviceSignals = {}
  const chrome = ua.match(/(?:Chrome|CriOS)\/(\d+)/)
  if (/Edg\//.test(ua)) signals.browserName = 'Microsoft Edge'
  else if (/OPR\//.test(ua)) signals.browserName = 'Opera'
  else if (/SamsungBrowser\//.test(ua)) signals.browserName = 'Samsung Internet'
  else if (/Firefox\//.test(ua)) signals.browserName = 'Firefox'
  else if (chrome) {
    signals.browserName = 'Chrome'
    signals.chromeVersion = Number(chrome[1])
  } else if (/Safari\//.test(ua)) signals.browserName = 'Safari'

  if (/Android/.test(ua)) {
    signals.osLabel = 'Android'
    signals.mobile = true
    signals.osSupported = false
  } else if (/iPhone|iPad|iPod/.test(ua)) {
    signals.osLabel = 'iOS'
    signals.mobile = true
    signals.osSupported = false
  } else if (/Windows NT 10/.test(ua)) {
    signals.osLabel = 'Windows 10 ou 11'
    signals.osSupported = true
  } else if (/Windows NT/.test(ua)) {
    signals.osLabel = 'Windows (version antérieure à Windows 10)'
    signals.osSupported = false
  } else if (/CrOS \S+ (\d+)/.test(ua)) {
    const platform = Number(ua.match(/CrOS \S+ (\d+)/)?.[1])
    signals.osLabel = `ChromeOS (plateforme ${platform})`
    signals.osSupported = platform >= 16389
  } else if (/Mac OS X/.test(ua)) {
    // Version figée par la réduction du user-agent : non concluante.
    signals.osLabel = 'macOS (version non fiable via le user-agent)'
  } else if (/Linux/.test(ua)) {
    signals.osLabel = 'Linux'
    signals.osSupported = true
  }
  return signals
}

function browserCriterion(signals: LocalAiDeviceSignals): LocalAiCriterion {
  const base = {
    id: 'browser' as const,
    label: 'Navigateur et système',
    kind: 'measured' as const,
    requirementLabel: `Chrome ${LOCAL_AI_REQUIRED_CHROME} ou plus récent sur ordinateur (Windows 10/11, macOS 13+, Linux ou Chromebook Plus)`,
  }
  const detected = [signals.browserName
    ? `${signals.browserName}${signals.chromeVersion ? ` ${signals.chromeVersion}` : ''}`
    : 'Navigateur non identifié', signals.osLabel].filter(Boolean).join(' · ')
  const ratio = signals.chromeVersion
    ? clampRatio(signals.chromeVersion / LOCAL_AI_REQUIRED_CHROME)
    : signals.browserName ? 0 : null
  if (signals.mobile || signals.osSupported === false) {
    return { ...base, status: 'ko', ratio, valueLabel: detected,
      detail: 'Système non pris en charge : Android, iOS et ChromeOS hors Chromebook Plus sont exclus par Chrome.' }
  }
  if (!signals.browserName) {
    return { ...base, status: 'unknown', kind: 'unmeasurable', ratio: null, valueLabel: detected,
      detail: 'Navigateur non identifiable depuis cette page : aucun verdict possible.' }
  }
  if (signals.browserName !== 'Chrome' || !signals.chromeVersion) {
    return { ...base, status: 'ko', ratio, valueLabel: detected,
      detail: 'La Prompt API web est proposée par Chrome ; ce navigateur ne l’expose pas.' }
  }
  if (signals.chromeVersion < LOCAL_AI_REQUIRED_CHROME) {
    return { ...base, status: 'ko', ratio, valueLabel: detected,
      detail: `Chrome ${signals.chromeVersion} est antérieur à Chrome ${LOCAL_AI_REQUIRED_CHROME}, première version de la Prompt API pour le web.` }
  }
  if (signals.osSupported === undefined) {
    return { ...base, status: 'unknown', ratio, valueLabel: detected,
      detail: 'Version de Chrome suffisante, mais le système n’a pas pu être confirmé (user-agent réduit).' }
  }
  return { ...base, status: 'ok', ratio, valueLabel: detected,
    detail: 'Navigateur et système dans les versions exigées par Chrome.' }
}

function storageCriterion(): LocalAiCriterion {
  // Jamais de barre disque depuis storage.estimate() : depuis Chrome 148
  // le quota rapporté est artificiel (usage + 10 Gio au plus), donc
  // quota moins usage vaudrait presque toujours ~10 Go, sous les 22 Go
  // requis : barre rouge en permanence même avec 500 Go libres. Le
  // critère est non mesurable depuis la page, sans verdict.
  return {
    id: 'storage',
    label: 'Espace de stockage',
    status: 'unknown',
    kind: 'unmeasurable',
    ratio: null,
    valueLabel: 'Non mesurable dans le navigateur',
    requirementLabel: `${LOCAL_AI_REQUIRED_STORAGE_GB} Go d’espace libre sur le volume du profil Chrome`,
    detail: 'Aucune API web n’expose l’espace disque libre réel (le quota de storage.estimate() est artificiel depuis Chrome 148, environ 10 Gio, et ne le reflète pas) : vérifiez l’espace libre dans votre explorateur de fichiers.',
  }
}

function ramCriterion(signals: LocalAiDeviceSignals): LocalAiCriterion {
  const base = {
    id: 'ram' as const,
    label: 'Mémoire vive (voie CPU)',
    requirementLabel: `${LOCAL_AI_REQUIRED_RAM_GB} Go de RAM et ${LOCAL_AI_REQUIRED_CORES} cœurs, ou GPU de plus de 4 Go de VRAM`,
  }
  const memory = signals.deviceMemoryGb
  if (memory === undefined) {
    return { ...base, status: 'unknown', kind: 'unmeasurable', ratio: null,
      valueLabel: 'Non mesurable dans ce navigateur',
      detail: 'Ce navigateur n’expose pas la mémoire de l’appareil (navigator.deviceMemory absent).' }
  }
  if (memory >= LOCAL_AI_REQUIRED_RAM_GB) {
    return { ...base, status: 'ok', kind: 'estimate', ratio: 1,
      valueLabel: `Palier navigateur : environ ${formatGb(memory)} de RAM`,
      detail: 'Palier approximatif déclaré par le navigateur (navigator.deviceMemory, arrondi en puissance de 2).' }
  }
  return { ...base, status: 'ko', kind: 'estimate',
    ratio: clampRatio(memory / LOCAL_AI_REQUIRED_RAM_GB),
    valueLabel: `Palier navigateur : environ ${formatGb(memory)} de RAM`,
    detail: 'Palier approximatif déclaré par le navigateur (navigator.deviceMemory, arrondi en puissance de 2), sous le seuil de la voie CPU ; la voie GPU reste possible, c’est un OU.' }
}

function coresCriterion(signals: LocalAiDeviceSignals): LocalAiCriterion {
  const base = {
    id: 'cores' as const,
    label: 'Cœurs du processeur (voie CPU)',
    requirementLabel: `${LOCAL_AI_REQUIRED_CORES} cœurs avec ${LOCAL_AI_REQUIRED_RAM_GB} Go de RAM, ou GPU de plus de 4 Go de VRAM`,
  }
  const cores = signals.hardwareConcurrency
  if (!cores) {
    return { ...base, status: 'unknown', kind: 'unmeasurable', ratio: null,
      valueLabel: 'Non mesurable dans ce navigateur',
      detail: 'Ce navigateur n’expose pas le nombre de cœurs (navigator.hardwareConcurrency absent).' }
  }
  const ok = cores >= LOCAL_AI_REQUIRED_CORES
  return { ...base, status: ok ? 'ok' : 'ko', kind: 'measured',
    ratio: clampRatio(cores / LOCAL_AI_REQUIRED_CORES),
    valueLabel: `${cores} cœurs logiques déclarés par le navigateur`,
    detail: ok
      ? 'Seuil de cœurs de la voie CPU atteint (cœurs logiques, pas physiques).'
      : 'Sous le seuil de cœurs de la voie CPU ; la voie GPU reste possible.' }
}

function gpuCriterion(signals: LocalAiDeviceSignals): LocalAiCriterion {
  return {
    id: 'gpu',
    label: 'Carte graphique (voie GPU)',
    status: 'unknown',
    kind: 'unmeasurable',
    ratio: null,
    valueLabel: signals.gpuName ? `GPU détecté : ${signals.gpuName}` : 'GPU non identifié par le navigateur',
    requirementLabel: 'GPU avec strictement plus de 4 Go de VRAM, ou CPU 16 Go de RAM et 4 cœurs',
    detail: 'La VRAM n’est exposée par aucune API web (WebGL/WebGPU donnent au mieux le nom du GPU) : aucun verdict possible sur ce critère.',
  }
}

/** Les cinq critères affichés quand le téléchargement est désactivé. */
export function buildLocalAiCriteria(signals: LocalAiDeviceSignals): LocalAiCriterion[] {
  return [
    browserCriterion(signals),
    storageCriterion(),
    ramCriterion(signals),
    coresCriterion(signals),
    gpuCriterion(signals),
  ]
}
