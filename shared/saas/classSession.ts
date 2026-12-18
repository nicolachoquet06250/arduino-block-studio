// Sessions de classe à plusieurs (SPEC-81, ADR-0037) : logique pure
// partagée client/serveur. Le code est un secret de session : 12
// caractères sur un alphabet sans ambiguïté (32 symboles, 60 bits),
// généré côté serveur avec un générateur cryptographique, stocké
// uniquement sous forme d'empreinte SHA-256 (voir
// server/utils/classSessions.ts) et affiché une seule fois à
// l'enseignant. Aucune donnée supplémentaire n'est collectée sur
// les élèves : seuls le compte existant, la jonction et les projets
// créés pendant la session sont enregistrés.
export const CLASS_SESSION_CODE_LENGTH = 12
export const CLASS_SESSION_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CLASS_SESSION_DURATIONS_HOURS = [2, 8, 24] as const
export const CLASS_SESSION_DEFAULT_DURATION_HOURS = 8
// Plafond anti-abus par élève et par session : les projets de classe
// ne consomment pas le quota personnel Découverte (3), mais une
// session ne doit pas devenir un cloud illimité déguisé.
export const CLASS_SESSION_MAX_PROJECTS_PER_STUDENT = 30

export type ClassSessionStatus = 'active' | 'inactive' | 'expired'

/** Normalise la saisie élève : casse, espaces et tirets ignorés. */
export function normalizeClassSessionCode(raw: unknown): string {
  return String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
}
export function isClassSessionCodeFormat(raw: unknown): boolean {
  const code = normalizeClassSessionCode(raw)
  return code.length === CLASS_SESSION_CODE_LENGTH
    && [...code].every(ch => CLASS_SESSION_CODE_ALPHABET.includes(ch))
}
/** Affichage enseignant : XXXX-XXXX-XXXX, dictable en classe. */
export function formatClassSessionCode(raw: unknown): string {
  const code = normalizeClassSessionCode(raw)
  return code.replace(/(.{4})(?=.)/g, '$1-')
}
export function classSessionDurationHours(raw: unknown): number {
  const hours = Number(raw)
  return (CLASS_SESSION_DURATIONS_HOURS as readonly number[]).includes(hours)
    ? hours : CLASS_SESSION_DEFAULT_DURATION_HOURS
}
export function classSessionStatus(
  session: { status?: unknown, expiresAt?: unknown } | null | undefined,
  at: Date = new Date(),
): ClassSessionStatus {
  if (!session || session.status !== 'active') return 'inactive'
  const expires = session.expiresAt ? new Date(session.expiresAt as any).getTime() : Number.NaN
  if (!Number.isFinite(expires) || expires <= at.getTime()) return 'expired'
  return 'active'
}
export const isClassSessionActive = (
  session: { status?: unknown, expiresAt?: unknown } | null | undefined,
  at: Date = new Date(),
): boolean => classSessionStatus(session, at) === 'active'

export interface ProjectCreationDecision {
  scope: 'classe' | 'personnel'
  allowed: boolean
  reason?: 'CLASS_SESSION_LIMIT' | 'CLOUD_LIMIT'
}
/**
 * Règle de création (SPEC-81) : session active rejointe -> le projet
 * appartient à la classe et ne consomme pas le quota personnel
 * (plafond de session dédié) ; sinon quota personnel du plan.
 */
export function projectCreationDecision(args: {
  sessionActive: boolean
  sessionProjectCount: number
  personalProjectCount: number
  maxPersonalProjects: number | null | undefined
}): ProjectCreationDecision {
  if (args.sessionActive) {
    return args.sessionProjectCount >= CLASS_SESSION_MAX_PROJECTS_PER_STUDENT
      ? { scope: 'classe', allowed: false, reason: 'CLASS_SESSION_LIMIT' }
      : { scope: 'classe', allowed: true }
  }
  const max = args.maxPersonalProjects
  return max !== null && max !== undefined && args.personalProjectCount >= max
    ? { scope: 'personnel', allowed: false, reason: 'CLOUD_LIMIT' }
    : { scope: 'personnel', allowed: true }
}

/** Nom de classe : 2 à 120 caractères après nettoyage. */
export function cleanClassName(raw: unknown): string | null {
  const name = String(raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 120)
  return name.length >= 2 ? name : null
}

// Limitation des tentatives de jonction par compte (fenêtre glissante).
// Le code fait 60 bits ; ce garde-fou borne en plus le balayage en ligne.
export const CLASS_JOIN_MAX_ATTEMPTS = 10
export const CLASS_JOIN_WINDOW_MS = 10 * 60 * 1000
export function joinAttemptAllowed(attempts: readonly number[], at: number): boolean {
  return attempts.filter(t => at - t < CLASS_JOIN_WINDOW_MS).length < CLASS_JOIN_MAX_ATTEMPTS
}
export function pruneJoinAttempts(attempts: readonly number[], at: number): number[] {
  return attempts.filter(t => at - t < CLASS_JOIN_WINDOW_MS)
}
