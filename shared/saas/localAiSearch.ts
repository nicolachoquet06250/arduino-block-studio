// Recherche par IA locale (demande Nicolas 2026-12-19) : API Chrome
// LanguageModel (Prompt API, Gemini Nano dans le navigateur).
// Sources officielles vérifiées le 2026-12-19 :
// https://developer.chrome.com/docs/ai/prompt-api
// https://developer.chrome.com/docs/ai/get-started
// Le modèle vit dans le navigateur de l'utilisateur : la préférence
// d'activation est donc locale à ce navigateur (localStorage), pas
// attachée au compte — un autre appareil peut ne pas avoir le modèle.
export const LOCAL_AI_STORAGE_KEY = 'arduino-block-studio.local-ai-search-enabled'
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
export const localAiCanToggle = (state: LocalAiState): boolean => state === 'available'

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
