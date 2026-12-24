// Canal vocal de classe (SPEC-82, ADR-0039) : logique pure partagée
// client/serveur. Strictement optionnel (précision Nicolas
// 2026-12-18) : rejoindre la session ne demande jamais le micro,
// aucun getUserMedia sans clic explicite d'ouverture du vocal,
// quitter le vocal ne quitte pas la session. Aucun enregistrement
// audio, nulle part : la voix circule en WebRTC entre navigateurs
// (relais TURN seulement s'il est configuré, voir ADR-0039).
import { classSessionStatus, type ClassSessionStatus } from './classSession'

// Palette EXACTE des blocs : mêmes couleurs de fond que
// app/assets/css/blockColors.module.css (setup, loop, io, delay,
// serial, servo, matrix, logic, variable, constant, operation).
// Vérifié par UNIT-SAAS-VOCAL-01 contre le fichier CSS réel.
export const BLOCK_COLOR_PALETTE = [
  '#d97706', // setup
  '#ea580c', // loop
  '#0d9488', // io
  '#dc2626', // delay
  '#334155', // serial
  '#9333ea', // servo
  '#db2777', // matrix
  '#2563eb', // logic
  '#15803d', // variable
  '#0f766e', // constant
  '#0e7490', // operation
] as const

/**
 * Couleur « aléatoire » d'un participant, stable pendant la session :
 * tirage déterministe (hachage session + utilisateur) dans la palette
 * des blocs, attribué par le serveur à la jonction pour que tous les
 * écrans voient la même couleur. Même session + même utilisateur =
 * même couleur (reconnexion incluse) ; autre session = nouveau tirage.
 */
export function voiceColorFor(sessionId: number, userId: number): string {
  const seed = `${sessionId}:${userId}`
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return BLOCK_COLOR_PALETTE[(hash >>> 0) % BLOCK_COLOR_PALETTE.length]!
}

/** Initiale ou initiales affichées dans le carré : « Mme Martin » -> MM,
 * « Élève » -> É, nom vide -> ?. Accents conservés, casse majuscule. */
export function voiceInitials(displayName: unknown): string {
  const words = String(displayName ?? '').trim().split(/[\s-]+/).filter(Boolean)
  if (!words.length) return '?'
  const first = [...words[0]!][0] ?? '?'
  if (words.length === 1) return first.toUpperCase()
  const last = [...words[words.length - 1]!][0] ?? ''
  return (first + last).toUpperCase()
}

// Détection d'activité vocale locale (AnalyserNode, RMS du micro).
// Hystérésis : seuil haut pour commencer à parler, seuil bas pour
// s'arrêter, pour éviter le clignotement du contour blanc.
export const VOICE_SPEAKING_RMS_ON = 0.045
export const VOICE_SPEAKING_RMS_OFF = 0.02
export function rmsLevel(samples: ArrayLike<number>): number {
  if (!samples.length) return 0
  let sum = 0
  for (let i = 0; i < samples.length; i++) {
    // Échantillons AnalyserNode centrés sur 128 (getByteTimeDomainData)
    // ou flottants centrés sur 0 (getFloatTimeDomainData) : les deux
    // sont acceptés, détectés par l'amplitude.
    const v = samples[i]!
    const centered = v > 1 || v < -1 ? (v - 128) / 128 : v
    sum += centered * centered
  }
  return Math.sqrt(sum / samples.length)
}
export function nextSpeakingState(current: boolean, rms: number, muted: boolean): boolean {
  if (muted) return false
  return current ? rms >= VOICE_SPEAKING_RMS_OFF : rms >= VOICE_SPEAKING_RMS_ON
}

// Plafond de la salle : maillage WebRTC (chaque navigateur envoie sa
// voix à chaque autre), honnêtement borné. Au-delà, il faudrait un
// SFU (voir ADR-0039) — jamais un échec silencieux.
export const VOICE_MAX_PEERS = 32

export type VoiceRole = 'enseignant' | 'eleve'
export interface VoiceParticipant {
  peerId: string
  userId: number
  displayName: string
  initials: string
  color: string
  role: VoiceRole
  muted: boolean
  speaking: boolean
  listenOnly: boolean
}

export type VoiceAccessRefusal =
  | 'VOICE_NO_SESSION' // aucune session rejointe / session inconnue
  | 'VOICE_NOT_PARTICIPANT' // ni enseignant de la classe, ni élève de la session
  | 'VOICE_SESSION_INACTIVE'
  | 'VOICE_SESSION_EXPIRED'
export type VoiceAccessDecision =
  | { allowed: true, role: VoiceRole }
  | { allowed: false, reason: VoiceAccessRefusal, status: ClassSessionStatus | null }

/**
 * Décision d'accès au canal (vérifiée serveur à chaque jonction) :
 * enseignant propriétaire de la classe OU élève ayant rejoint, et
 * session active uniquement. Hors session / non-participant /
 * désactivée / expirée = refus, jamais d'accès dégradé.
 */
export function voiceAccessDecision(args: {
  session: { status?: unknown, expiresAt?: unknown } | null | undefined
  isTeacherOfClass: boolean
  isJoinedStudent: boolean
  at?: Date
}): VoiceAccessDecision {
  if (!args.session) return { allowed: false, reason: 'VOICE_NO_SESSION', status: null }
  if (!args.isTeacherOfClass && !args.isJoinedStudent)
    return { allowed: false, reason: 'VOICE_NOT_PARTICIPANT', status: classSessionStatus(args.session, args.at) }
  const status = classSessionStatus(args.session, args.at)
  if (status === 'inactive') return { allowed: false, reason: 'VOICE_SESSION_INACTIVE', status }
  if (status === 'expired') return { allowed: false, reason: 'VOICE_SESSION_EXPIRED', status }
  return { allowed: true, role: args.isTeacherOfClass ? 'enseignant' : 'eleve' }
}

// Signalisation WebRTC relayée par le serveur de l'app (offres,
// réponses, candidats ICE). Validation stricte des formes : le
// serveur ne relaie que ces trois types, bornés en taille, entre
// pairs de la même salle.
export const VOICE_SIGNAL_TYPES = ['offer', 'answer', 'ice'] as const
export type VoiceSignalType = typeof VOICE_SIGNAL_TYPES[number]
export const VOICE_SIGNAL_MAX_BYTES = 64 * 1024
export function cleanVoiceSignal(raw: unknown): { type: VoiceSignalType, payload: unknown } | null {
  if (!raw || typeof raw !== 'object') return null
  const { type, payload } = raw as { type?: unknown, payload?: unknown }
  if (!(VOICE_SIGNAL_TYPES as readonly unknown[]).includes(type)) return null
  if (payload === undefined || payload === null) return null
  try {
    if (JSON.stringify(payload).length > VOICE_SIGNAL_MAX_BYTES) return null
  } catch { return null }
  if (type === 'ice') {
    const c = payload as { candidate?: unknown }
    if (typeof c !== 'object' || (c.candidate !== null && typeof c.candidate !== 'string')) return null
  } else {
    const d = payload as { type?: unknown, sdp?: unknown }
    if (d.type !== type || typeof d.sdp !== 'string' || !d.sdp) return null
  }
  return { type: type as VoiceSignalType, payload }
}

// Configuration ICE : STUN pour la traversée NAT simple (même réseau
// ou NAT favorable), TURN configurable par variables d'environnement
// pour le vrai relais de voix (NAT symétrique, réseaux d'école
// filtrés). Sans TURN, certains réseaux ne se joindront pas : c'est
// dit honnêtement dans l'ADR-0039, pas masqué.
export interface VoiceIceConfig {
  stunUrls: string
  turnUrls: string
  turnUsername: string
  turnCredential: string
}
export const DEFAULT_VOICE_STUN_URLS = 'stun:stun.l.google.com:19302'
export function voiceIceServers(config: Partial<VoiceIceConfig>): RTCIceServerLike[] {
  const servers: RTCIceServerLike[] = []
  const stun = (config.stunUrls ?? DEFAULT_VOICE_STUN_URLS).split(',').map(s => s.trim()).filter(Boolean)
  // « none » = aucun STUN externe (réseau local uniquement, choix explicite).
  const stunUrls = stun.filter(u => u.toLowerCase() !== 'none')
  if (stunUrls.length) servers.push({ urls: stunUrls })
  const turn = (config.turnUrls ?? '').split(',').map(s => s.trim()).filter(Boolean)
  if (turn.length && config.turnUsername && config.turnCredential)
    servers.push({ urls: turn, username: config.turnUsername, credential: config.turnCredential })
  return servers
}
export interface RTCIceServerLike { urls: string[], username?: string, credential?: string }
export const voiceTurnConfigured = (config: Partial<VoiceIceConfig>): boolean =>
  !!(config.turnUrls?.trim() && config.turnUsername && config.turnCredential)
