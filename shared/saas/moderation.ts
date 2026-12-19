// Modération avancée des comptes (demande Nicolas 2026-12-19, SPEC-76) :
// suspension motivée et bornée dans le temps, réactivation motivée,
// historique issu du journal d'audit. Logique pure partagée client/serveur :
// le serveur revérifie tout, le navigateur ne décide jamais des droits.

export interface ModerationUser {
  id: number
  displayName: string
  email: string
  status: string
  planCode?: string
  adminRole?: string | null
  isOwner?: boolean
  suspensionReason?: string | null
  suspendedAt?: string | null
  suspendedUntil?: string | null
  createdAt?: string | null
}

/** Durées proposées ; null = suspension sans date de fin automatique. */
export const MODERATION_DURATIONS: { days: number | null, label: string }[] = [
  { days: 1, label: '1 jour' },
  { days: 7, label: '7 jours' },
  { days: 30, label: '30 jours' },
  { days: 90, label: '90 jours' },
  { days: null, label: 'Sans date de fin (réactivation manuelle)' },
]

export const MODERATION_REASON_MAX = 500

export interface ModerationInput { reason: string, durationDays: number | null }

/** Valide motif + durée ; renvoie le message d'erreur ou null si valide. */
export function validateModerationInput(input: {
  reason?: unknown
  durationDays?: unknown
}, requireDuration: boolean): string | null {
  const reason = typeof input.reason === 'string' ? input.reason.trim() : ''
  if (reason.length < 3)
    return 'Motif de modération obligatoire (3 caractères minimum) : il est journalisé dans l’audit.'
  if (reason.length > MODERATION_REASON_MAX)
    return `Motif trop long (${MODERATION_REASON_MAX} caractères maximum).`
  if (requireDuration) {
    const days = input.durationDays
    if (days !== null && days !== undefined
      && !MODERATION_DURATIONS.some(duration => duration.days === days))
      return 'Durée de suspension invalide : choisissez 1, 7, 30, 90 jours ou sans date de fin.'
  }
  return null
}

export function moderationUntil(durationDays: number | null, from = new Date()): Date | null {
  if (durationDays === null) return null
  return new Date(from.getTime() + durationDays * 86_400_000)
}

/** Suspension encore en vigueur à l'instant donné (échéance dépassée = expirée). */
export function isSuspensionActive(
  user: { status?: string | null, suspendedUntil?: string | Date | null },
  now = new Date(),
): boolean {
  if (user.status !== 'suspendu') return false
  if (!user.suspendedUntil) return true
  const until = user.suspendedUntil instanceof Date
    ? user.suspendedUntil : new Date(user.suspendedUntil)
  return Number.isNaN(until.getTime()) || until.getTime() > now.getTime()
}

export type ModerationFilter = 'tous' | 'actifs' | 'suspendus' | 'administrateurs'

/** Recherche plein texte + filtre d'état, insensibles à la casse et aux accents. */
export function filterModerationUsers(
  users: readonly ModerationUser[],
  query: string,
  filter: ModerationFilter,
): ModerationUser[] {
  const normalize = (value: string) =>
    value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const needle = normalize(query.trim())
  return users.filter((user) => {
    if (filter === 'actifs' && user.status === 'suspendu') return false
    if (filter === 'suspendus' && user.status !== 'suspendu') return false
    if (filter === 'administrateurs' && !user.adminRole) return false
    if (!needle) return true
    return normalize(`${user.displayName} ${user.email} ${user.planCode ?? ''} ${user.status} ${user.adminRole ?? ''}`)
      .includes(needle)
  })
}

/**
 * Qui peut modérer qui, côté serveur comme côté affichage : le
 * propriétaire n'est jamais suspendable, on ne se suspend pas soi-même,
 * et modérer un administrateur exige le propriétaire.
 */
export function moderationRefusal(input: {
  actorId: number
  actorRole: string | null | undefined
  target: { id: number, adminRole?: string | null, isOwner?: boolean }
}): string | null {
  if (input.target.isOwner || input.target.adminRole === 'proprietaire')
    return 'Le propriétaire de la plateforme ne peut pas être suspendu.'
  if (Number(input.target.id) === Number(input.actorId))
    return 'Vous ne pouvez pas modérer votre propre compte.'
  if (input.target.adminRole && input.actorRole !== 'proprietaire')
    return 'Seul le propriétaire peut suspendre ou réactiver un administrateur.'
  return null
}
