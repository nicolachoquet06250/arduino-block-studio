// Contenu cloud d'un projet éditeur (SPEC-79) : enveloppe versionnée stockée
// dans la colonne JSON `projects.blocks`. Local-first : la copie navigateur
// reste la sauvegarde immédiate, le cloud est la copie synchronisée du compte.
// Rétrocompatibilité : les anciens projets dashboard ont `blocks: []` (tableau
// de blocs nu) — ils se lisent comme un projet vide ouvrable dans l'éditeur.
export const CLOUD_PROJECT_FORMAT = 'arduino-block-studio-cloud'
export const CLOUD_PROJECT_VERSION = 1
export const MAX_CLOUD_CONTENT_BYTES = 2 * 1024 * 1024
export const MAX_CLOUD_BLOCKS = 2000

export interface CloudProjectContent {
  name: string
  blocks: unknown[]
  activeFunctionId: string | null
  libraries?: string[]
  wiring?: unknown[]
  /** Identifiant du projet local d'origine (anti-doublon à l'import). */
  localId?: string
  updatedAt?: number
}

const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)

function countBlocks(blocks: unknown[], depth = 0): number {
  if (depth > 32) return Number.POSITIVE_INFINITY
  let total = 0
  for (const block of blocks) {
    total++
    if (record(block) && Array.isArray(block.children)) total += countBlocks(block.children, depth + 1)
    if (total > MAX_CLOUD_BLOCKS) return total
  }
  return total
}

/** Valide un contenu avant écriture serveur ; renvoie un message ou null. */
export function cloudContentError(content: unknown): string | null {
  if (!record(content)) return 'Contenu de projet invalide.'
  if (!Array.isArray(content.blocks)) return 'Contenu de projet invalide : blocs absents.'
  if (countBlocks(content.blocks) > MAX_CLOUD_BLOCKS)
    return `Projet trop volumineux (maximum ${MAX_CLOUD_BLOCKS} blocs).`
  if (content.libraries !== undefined && !Array.isArray(content.libraries))
    return 'Contenu de projet invalide : bibliothèques.'
  if (content.wiring !== undefined && !Array.isArray(content.wiring))
    return 'Contenu de projet invalide : câblage.'
  let bytes = 0
  try { bytes = new TextEncoder().encode(JSON.stringify(content)).length } catch { return 'Contenu de projet invalide.' }
  if (bytes > MAX_CLOUD_CONTENT_BYTES) return 'Projet trop volumineux (maximum 2 Mo).'
  return null
}

export function encodeCloudProject(content: CloudProjectContent): Record<string, unknown> {
  return { format: CLOUD_PROJECT_FORMAT, version: CLOUD_PROJECT_VERSION, project: content }
}

/** Lit la colonne `blocks` : enveloppe v1, ancien tableau nu, ou null. */
export function decodeCloudProject(raw: unknown, fallbackName = 'Projet cloud'): CloudProjectContent {
  if (Array.isArray(raw))
    return { name: fallbackName, blocks: raw, activeFunctionId: null }
  if (record(raw) && raw.format === CLOUD_PROJECT_FORMAT && record(raw.project)) {
    const p = raw.project
    return {
      name: typeof p.name === 'string' && p.name.trim() ? p.name : fallbackName,
      blocks: Array.isArray(p.blocks) ? p.blocks : [],
      activeFunctionId: typeof p.activeFunctionId === 'string' ? p.activeFunctionId : null,
      ...(Array.isArray(p.libraries) ? { libraries: p.libraries.filter((x): x is string => typeof x === 'string') } : {}),
      ...(Array.isArray(p.wiring) ? { wiring: p.wiring } : {}),
      ...(typeof p.localId === 'string' ? { localId: p.localId } : {}),
      ...(typeof p.updatedAt === 'number' ? { updatedAt: p.updatedAt } : {}),
    }
  }
  return { name: fallbackName, blocks: [], activeFunctionId: null }
}

/** Limite serveur : null = illimité (Maker, Classe & Pro, propriétaire). */
export function cloudLimitReached(currentCount: number, max: number | null | undefined): boolean {
  return max !== null && max !== undefined && currentCount >= max
}

/**
 * Plan d'import des projets locaux à la première connexion : on importe dans
 * l'ordre fourni jusqu'à la limite du plan, le reste est signalé — jamais
 * supprimé localement (sans perte).
 */
export function planLocalImport<T>(items: T[], currentCount: number, max: number | null | undefined): { toImport: T[], skipped: T[] } {
  if (max === null || max === undefined) return { toImport: [...items], skipped: [] }
  const room = Math.max(0, max - currentCount)
  return { toImport: items.slice(0, room), skipped: items.slice(room) }
}

export type CloudSyncState = 'demo' | 'local' | 'chargement' | 'enregistre' | 'en-cours' | 'erreur' | 'hors-ligne'
export const CLOUD_SYNC_LABELS: Record<CloudSyncState, string> = {
  local: 'Sur cet appareil uniquement',
  demo: 'Démo · sans sauvegarde',
  chargement: 'Connexion au cloud…',
  enregistre: 'Enregistré dans le cloud',
  'en-cours': 'Enregistrement cloud…',
  erreur: 'Erreur de synchronisation cloud',
  'hors-ligne': 'Hors ligne — copie locale conservée',
}
