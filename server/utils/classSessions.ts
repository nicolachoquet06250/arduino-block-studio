// Codes de session de classe (SPEC-81) : génération cryptographique,
// empreinte SHA-256 en base, jamais le code en clair. Le code n'est
// renvoyé qu'à la génération/rotation ; perdu = rotation.
import { createHash, randomBytes } from 'node:crypto'
import { CLASS_SESSION_CODE_ALPHABET, CLASS_SESSION_CODE_LENGTH, formatClassSessionCode, joinAttemptAllowed, normalizeClassSessionCode, pruneJoinAttempts } from '#shared/saas/classSession'

export function generateClassSessionCode(): string {
  // Rejet d'échantillonnage : alphabet de 32, un octet masqué à 5 bits
  // est uniforme sans biais modulo.
  let code = ''
  while (code.length < CLASS_SESSION_CODE_LENGTH) {
    for (const byte of randomBytes(CLASS_SESSION_CODE_LENGTH)) {
      code += CLASS_SESSION_CODE_ALPHABET[byte & 31]
      if (code.length === CLASS_SESSION_CODE_LENGTH) break
    }
  }
  return formatClassSessionCode(code)
}
export const hashClassSessionCode = (raw: unknown): string =>
  createHash('sha256').update(normalizeClassSessionCode(raw)).digest('hex')

// Tentatives de jonction par compte, en mémoire du processus (le code
// 60 bits reste la protection principale ; limite documentée SPEC-81).
const attempts = new Map<number, number[]>()
export function recordJoinAttempt(userId: number, at = Date.now()): boolean {
  const kept = pruneJoinAttempts(attempts.get(userId) ?? [], at)
  if (!joinAttemptAllowed(kept, at)) { attempts.set(userId, kept); return false }
  kept.push(at); attempts.set(userId, kept); return true
}
export function clearJoinAttempts(userId: number): void { attempts.delete(userId) }
