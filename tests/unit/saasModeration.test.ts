import { describe, expect, it } from 'vitest'
import {
  filterModerationUsers,
  isSuspensionActive,
  moderationRefusal,
  moderationUntil,
  validateModerationInput,
  type ModerationUser,
} from '#shared/saas/moderation'

const users: ModerationUser[] = [
  { id: 1, displayName: 'Marie Dupont', email: 'marie@exemple.fr', status: 'actif', planCode: 'maker' },
  { id: 2, displayName: 'Léo Martin', email: 'leo@exemple.fr', status: 'suspendu', planCode: 'decouverte', suspensionReason: 'Spam' },
  { id: 3, displayName: 'Sonia Support', email: 'support@exemple.fr', status: 'actif', adminRole: 'support' },
  { id: 4, displayName: 'Nicolas Choquet', email: 'nicolas@exemple.fr', status: 'actif', adminRole: 'proprietaire', isOwner: true },
]

describe('modération avancée des comptes', () => {
  it('UNIT-SAAS-MOD-01: motif et durée validés, échéance et expiration calculées', () => {
    expect(validateModerationInput({ reason: '', durationDays: 7 }, true)).toContain('Motif')
    expect(validateModerationInput({ reason: 'ab', durationDays: 7 }, true)).toContain('Motif')
    expect(validateModerationInput({ reason: 'Spam répété', durationDays: 3 }, true)).toContain('Durée')
    expect(validateModerationInput({ reason: 'Spam répété', durationDays: 7 }, true)).toBeNull()
    expect(validateModerationInput({ reason: 'Spam répété', durationDays: null }, true)).toBeNull()
    expect(validateModerationInput({ reason: 'x'.repeat(501), durationDays: 7 }, true)).toContain('trop long')
    expect(validateModerationInput({ reason: 'Recours accepté' }, false)).toBeNull()
    const from = new Date('2026-12-19T08:00:00Z')
    expect(moderationUntil(7, from)?.toISOString()).toBe('2026-12-26T08:00:00.000Z')
    expect(moderationUntil(null, from)).toBeNull()
    expect(isSuspensionActive({ status: 'suspendu', suspendedUntil: '2026-12-26T08:00:00Z' }, from)).toBe(true)
    expect(isSuspensionActive({ status: 'suspendu', suspendedUntil: '2026-12-18T08:00:00Z' }, from)).toBe(false)
    expect(isSuspensionActive({ status: 'suspendu', suspendedUntil: null }, from)).toBe(true)
    expect(isSuspensionActive({ status: 'actif', suspendedUntil: null }, from)).toBe(false)
  })

  it('UNIT-SAAS-MOD-02: recherche et filtres de comptes, refus de modération selon les droits', () => {
    expect(filterModerationUsers(users, '', 'tous')).toHaveLength(4)
    expect(filterModerationUsers(users, 'leo', 'tous').map(u => u.id)).toEqual([2])
    expect(filterModerationUsers(users, 'LÉO', 'suspendus').map(u => u.id)).toEqual([2])
    expect(filterModerationUsers(users, '', 'actifs').map(u => u.id)).toEqual([1, 3, 4])
    expect(filterModerationUsers(users, '', 'administrateurs').map(u => u.id)).toEqual([3, 4])
    expect(filterModerationUsers(users, 'maker', 'tous').map(u => u.id)).toEqual([1])
    // Propriétaire jamais suspendable, pas d'auto-modération, admin
    // modérable uniquement par le propriétaire.
    expect(moderationRefusal({ actorId: 9, actorRole: 'super_admin', target: users[3]! }))
      .toContain('propriétaire')
    expect(moderationRefusal({ actorId: 1, actorRole: 'support', target: users[0]! }))
      .toContain('propre compte')
    expect(moderationRefusal({ actorId: 9, actorRole: 'support', target: users[2]! }))
      .toContain('Seul le propriétaire')
    expect(moderationRefusal({ actorId: 4, actorRole: 'proprietaire', target: users[2]! })).toBeNull()
    expect(moderationRefusal({ actorId: 9, actorRole: 'support', target: users[0]! })).toBeNull()
  })
})
