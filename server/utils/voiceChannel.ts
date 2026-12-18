// Canal vocal de classe (SPEC-82, ADR-0039) : salle de signalisation
// en mémoire du processus. Le serveur ne voit jamais l'audio : il
// relaie uniquement la présence et la signalisation WebRTC (offres,
// réponses, candidats ICE) entre pairs de la même session active.
// La voix circule de navigateur à navigateur, ou via le relais TURN
// configuré par variables d'environnement quand le NAT l'exige.
// Aucun enregistrement, aucune persistance : tout disparaît avec la
// session (désactivation, expiration, départ, redémarrage).
import { randomUUID } from 'node:crypto'
import {
  VOICE_MAX_PEERS, voiceColorFor, voiceInitials,
  type VoiceParticipant, type VoiceRole, type VoiceSignalType,
} from '#shared/saas/voiceChannel'

export interface VoicePeer extends VoiceParticipant {
  sessionId: number
  classId: number
  className: string
  joinedAt: number
  lastSeenAt: number
  send: ((event: string, data: unknown) => void) | null
}

const rooms = new Map<number, Map<string, VoicePeer>>()

export const publicVoicePeer = (peer: VoicePeer): VoiceParticipant => ({
  peerId: peer.peerId, userId: peer.userId, displayName: peer.displayName,
  initials: peer.initials, color: peer.color, role: peer.role,
  muted: peer.muted, speaking: peer.speaking, listenOnly: peer.listenOnly,
})
export function voiceRoster(sessionId: number): VoiceParticipant[] {
  return [...(rooms.get(sessionId)?.values() ?? [])]
    .sort((a, b) => a.joinedAt - b.joinedAt).map(publicVoicePeer)
}
export function getVoicePeer(peerId: string): VoicePeer | null {
  for (const room of rooms.values()) {
    const peer = room.get(peerId)
    if (peer) return peer
  }
  return null
}
function broadcast(sessionId: number, event: string, data: unknown, exceptPeerId?: string) {
  for (const peer of rooms.get(sessionId)?.values() ?? [])
    if (peer.peerId !== exceptPeerId) peer.send?.(event, data)
}
export function broadcastVoicePresence(sessionId: number) {
  broadcast(sessionId, 'presence', { participants: voiceRoster(sessionId) })
}

export type VoiceJoinResult =
  | { ok: true, peer: VoicePeer, replacedPeerId: string | null }
  | { ok: false, reason: 'VOICE_ROOM_FULL' }
/**
 * Jonction vérifiée en amont (accès session, route API) : crée le pair,
 * couleur de la palette des blocs stable pour la session. Un même
 * compte qui rouvre le vocal remplace son ancien pair (pas de doublon).
 */
export function joinVoiceRoom(args: {
  sessionId: number, classId: number, className: string
  userId: number, displayName: string, role: VoiceRole, listenOnly?: boolean
}): VoiceJoinResult {
  let room = rooms.get(args.sessionId)
  if (!room) { room = new Map(); rooms.set(args.sessionId, room) }
  let replacedPeerId: string | null = null
  for (const peer of room.values())
    if (peer.userId === args.userId) replacedPeerId = peer.peerId
  if (!replacedPeerId && room.size >= VOICE_MAX_PEERS) return { ok: false, reason: 'VOICE_ROOM_FULL' }
  if (replacedPeerId) {
    const old = room.get(replacedPeerId)!
    old.send?.('replaced', { reason: 'Le canal vocal a été rouvert dans une autre fenêtre.' })
    room.delete(replacedPeerId)
  }
  const peer: VoicePeer = {
    peerId: randomUUID(),
    sessionId: args.sessionId, classId: args.classId, className: args.className,
    userId: args.userId, displayName: args.displayName,
    initials: voiceInitials(args.displayName),
    color: voiceColorFor(args.sessionId, args.userId),
    role: args.role, muted: false, speaking: false,
    listenOnly: !!args.listenOnly,
    joinedAt: Date.now(), lastSeenAt: Date.now(), send: null,
  }
  room.set(peer.peerId, peer)
  broadcastVoicePresence(args.sessionId)
  return { ok: true, peer, replacedPeerId }
}
/** Départ du vocal uniquement : la session de classe n'est pas touchée. */
export function leaveVoiceRoom(peerId: string): VoicePeer | null {
  const peer = getVoicePeer(peerId)
  if (!peer) return null
  const room = rooms.get(peer.sessionId)
  room?.delete(peerId)
  if (room && !room.size) rooms.delete(peer.sessionId)
  else broadcastVoicePresence(peer.sessionId)
  return peer
}
/** Relais de signalisation : même salle uniquement, cible exacte. */
export function relayVoiceSignal(fromPeerId: string, toPeerId: string, type: VoiceSignalType, payload: unknown): boolean {
  const from = getVoicePeer(fromPeerId)
  const to = getVoicePeer(toPeerId)
  if (!from || !to || from.sessionId !== to.sessionId || from.peerId === to.peerId) return false
  if (!to.send) return false
  to.send('signal', { from: from.peerId, type, payload })
  return true
}
/** État micro/parole diffusé à la salle (indicateur contour blanc). */
export function updateVoicePeerState(peerId: string, state: { muted?: boolean, speaking?: boolean }): VoicePeer | null {
  const peer = getVoicePeer(peerId)
  if (!peer) return null
  const muted = state.muted ?? peer.muted
  const speaking = muted ? false : (state.speaking ?? peer.speaking)
  if (muted === peer.muted && speaking === peer.speaking) return peer
  peer.muted = muted; peer.speaking = speaking; peer.lastSeenAt = Date.now()
  broadcastVoicePresence(peer.sessionId)
  return peer
}
/** Session désactivée/expirée/supprimée : canal fermé pour tout le monde. */
export function closeVoiceRoom(sessionId: number, reason = 'La session de classe est terminée : le canal vocal est fermé.'): number {
  const room = rooms.get(sessionId)
  if (!room) return 0
  const count = room.size
  for (const peer of room.values()) peer.send?.('closed', { reason })
  rooms.delete(sessionId)
  return count
}
export const voiceRoomSize = (sessionId: number): number => rooms.get(sessionId)?.size ?? 0
/** Tests uniquement : repart d'une salle vide. */
export function resetVoiceRooms(): void { rooms.clear() }
