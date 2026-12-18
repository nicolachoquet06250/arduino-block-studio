import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import {
  BLOCK_COLOR_PALETTE, VOICE_MAX_PEERS, cleanVoiceSignal, nextSpeakingState,
  rmsLevel, voiceAccessDecision, voiceColorFor, voiceIceServers,
  voiceInitials, voiceTurnConfigured,
} from '#shared/saas/voiceChannel'
import {
  closeVoiceRoom, getVoicePeer, joinVoiceRoom, leaveVoiceRoom,
  relayVoiceSignal, resetVoiceRooms, updateVoicePeerState, voiceRoster,
} from '../../server/utils/voiceChannel'

// SPEC-82 / ADR-0039 : canal vocal de classe, strictement optionnel.
describe('canal vocal de classe', () => {
  it('UNIT-SAAS-VOCAL-01: couleurs = palette exacte des blocs, stable pendant la session', () => {
    const css = readFileSync('app/assets/css/blockColors.module.css', 'utf8')
    const blockColors = [...css.matchAll(/background-color:\s*(#[0-9a-f]{6})/gi)].map(m => m[1]!.toLowerCase())
    expect([...BLOCK_COLOR_PALETTE]).toEqual(blockColors)
    // Stable : même session + même utilisateur = même couleur (reconnexion incluse).
    expect(voiceColorFor(42, 7)).toBe(voiceColorFor(42, 7))
    expect(BLOCK_COLOR_PALETTE).toContain(voiceColorFor(42, 7))
    // Tirage réparti dans la palette, pas une couleur unique.
    const used = new Set(Array.from({ length: 60 }, (_, i) => voiceColorFor(42, i + 1)))
    expect(used.size).toBeGreaterThan(6)
    for (const color of used) expect(BLOCK_COLOR_PALETTE).toContain(color)
  })

  it('UNIT-SAAS-VOCAL-02: initiales du carré, accents et cas limites', () => {
    expect(voiceInitials('Mme Martin')).toBe('MM')
    expect(voiceInitials('Élève Session')).toBe('ÉS')
    expect(voiceInitials('Nicolas')).toBe('N')
    expect(voiceInitials('Jean-Luc Picard')).toBe('JP')
    expect(voiceInitials('  ')).toBe('?')
    expect(voiceInitials(null)).toBe('?')
  })

  it('UNIT-SAAS-VOCAL-03: détection de parole locale, hystérésis, micro coupé jamais parlant', () => {
    expect(rmsLevel(new Float32Array(64))).toBe(0)
    expect(rmsLevel(new Float32Array(64).fill(0.5))).toBeCloseTo(0.5)
    expect(rmsLevel(new Uint8Array(64).fill(128))).toBe(0)
    expect(nextSpeakingState(false, 0.01, false)).toBe(false)
    expect(nextSpeakingState(false, 0.2, false)).toBe(true)
    expect(nextSpeakingState(true, 0.03, false)).toBe(true) // hystérésis
    expect(nextSpeakingState(true, 0.005, false)).toBe(false)
    expect(nextSpeakingState(true, 0.9, true)).toBe(false) // coupé = jamais parlant
    expect(nextSpeakingState(false, 0.9, true)).toBe(false)
  })

  it('UNIT-SAAS-VOCAL-04: accès refusé hors session, non-participant, désactivée, expirée', () => {
    const active = { status: 'active', expiresAt: new Date(Date.now() + 3600_000) }
    expect(voiceAccessDecision({ session: active, isTeacherOfClass: true, isJoinedStudent: false }))
      .toEqual({ allowed: true, role: 'enseignant' })
    expect(voiceAccessDecision({ session: active, isTeacherOfClass: false, isJoinedStudent: true }))
      .toEqual({ allowed: true, role: 'eleve' })
    expect(voiceAccessDecision({ session: null, isTeacherOfClass: false, isJoinedStudent: false }))
      .toMatchObject({ allowed: false, reason: 'VOICE_NO_SESSION' })
    expect(voiceAccessDecision({ session: active, isTeacherOfClass: false, isJoinedStudent: false }))
      .toMatchObject({ allowed: false, reason: 'VOICE_NOT_PARTICIPANT' })
    expect(voiceAccessDecision({ session: { status: 'inactive', expiresAt: active.expiresAt }, isTeacherOfClass: true, isJoinedStudent: true }))
      .toMatchObject({ allowed: false, reason: 'VOICE_SESSION_INACTIVE' })
    expect(voiceAccessDecision({ session: { status: 'active', expiresAt: new Date(Date.now() - 1000) }, isTeacherOfClass: false, isJoinedStudent: true }))
      .toMatchObject({ allowed: false, reason: 'VOICE_SESSION_EXPIRED' })
  })

  it('UNIT-SAAS-VOCAL-05: salle de signalisation, présence, relais isolé, fermeture, capacité', () => {
    resetVoiceRooms()
    const teacher = joinVoiceRoom({ sessionId: 1, classId: 9, className: '6e B', userId: 1, displayName: 'Mme Martin', role: 'enseignant' })
    const student = joinVoiceRoom({ sessionId: 1, classId: 9, className: '6e B', userId: 2, displayName: 'Élève Test', role: 'eleve' })
    const outsider = joinVoiceRoom({ sessionId: 2, classId: 10, className: 'Autre', userId: 3, displayName: 'Autre Élève', role: 'eleve' })
    expect(teacher.ok && student.ok && outsider.ok).toBe(true)
    if (!teacher.ok || !student.ok || !outsider.ok) return
    expect(voiceRoster(1).map(p => p.displayName)).toEqual(['Mme Martin', 'Élève Test'])
    expect(voiceRoster(1)[0]).toMatchObject({ initials: 'MM', role: 'enseignant' })
    expect(BLOCK_COLOR_PALETTE).toContain(voiceRoster(1)[1]!.color)

    const received: any[] = []
    student.peer.send = (event, data) => received.push({ event, data })
    outsider.peer.send = (event, data) => received.push({ event: `outsider:${event}`, data })
    expect(relayVoiceSignal(teacher.peer.peerId, student.peer.peerId, 'offer', { type: 'offer', sdp: 'x' })).toBe(true)
    expect(received).toEqual([{ event: 'signal', data: { from: teacher.peer.peerId, type: 'offer', payload: { type: 'offer', sdp: 'x' } } }])
    // Isolation : aucun relais entre sessions, ni vers soi-même.
    expect(relayVoiceSignal(teacher.peer.peerId, outsider.peer.peerId, 'offer', { type: 'offer', sdp: 'x' })).toBe(false)
    expect(relayVoiceSignal(teacher.peer.peerId, teacher.peer.peerId, 'ice', { candidate: 'x' })).toBe(false)

    // Parole/micro diffusés ; micro coupé force parole à faux.
    updateVoicePeerState(student.peer.peerId, { speaking: true })
    expect(voiceRoster(1).find(p => p.userId === 2)?.speaking).toBe(true)
    updateVoicePeerState(student.peer.peerId, { muted: true, speaking: true })
    expect(voiceRoster(1).find(p => p.userId === 2)).toMatchObject({ muted: true, speaking: false })

    // Rouvrir le vocal remplace l'ancien pair du même compte.
    const reopened = joinVoiceRoom({ sessionId: 1, classId: 9, className: '6e B', userId: 2, displayName: 'Élève Test', role: 'eleve' })
    expect(reopened.ok && reopened.replacedPeerId).toBe(student.peer.peerId)
    expect(voiceRoster(1)).toHaveLength(2)
    expect(getVoicePeer(student.peer.peerId)).toBeNull()

    // Départ du vocal, puis fermeture de session = canal fermé pour tous.
    if (reopened.ok) leaveVoiceRoom(reopened.peer.peerId)
    expect(voiceRoster(1)).toHaveLength(1)
    const closedEvents: string[] = []
    teacher.peer.send = event => closedEvents.push(event)
    expect(closeVoiceRoom(1)).toBe(1)
    expect(closedEvents).toContain('closed')
    expect(voiceRoster(1)).toEqual([])

    // Capacité bornée, refus explicite.
    resetVoiceRooms()
    for (let i = 1; i <= VOICE_MAX_PEERS; i++)
      expect(joinVoiceRoom({ sessionId: 5, classId: 1, className: 'Pleine', userId: i, displayName: `Élève ${i}`, role: 'eleve' }).ok).toBe(true)
    expect(joinVoiceRoom({ sessionId: 5, classId: 1, className: 'Pleine', userId: 999, displayName: 'De trop', role: 'eleve' }))
      .toEqual({ ok: false, reason: 'VOICE_ROOM_FULL' })
    resetVoiceRooms()
  })

  it('UNIT-SAAS-VOCAL-06: validation signalisation et configuration ICE STUN/TURN', () => {
    expect(cleanVoiceSignal({ type: 'offer', payload: { type: 'offer', sdp: 'v=0' } })).not.toBeNull()
    expect(cleanVoiceSignal({ type: 'answer', payload: { type: 'offer', sdp: 'v=0' } })).toBeNull()
    expect(cleanVoiceSignal({ type: 'ice', payload: { candidate: 'candidate:1' } })).not.toBeNull()
    expect(cleanVoiceSignal({ type: 'chat', payload: { text: 'bonjour' } })).toBeNull()
    expect(cleanVoiceSignal({ type: 'offer', payload: { type: 'offer', sdp: 'x'.repeat(70_000) } })).toBeNull()
    expect(cleanVoiceSignal(null)).toBeNull()

    // Sans TURN : STUN par défaut seulement (honnête, ADR-0039).
    expect(voiceIceServers({})).toEqual([{ urls: ['stun:stun.l.google.com:19302'] }])
    expect(voiceTurnConfigured({})).toBe(false)
    // STUN désactivable explicitement (réseau local uniquement).
    expect(voiceIceServers({ stunUrls: 'none' })).toEqual([])
    // TURN configuré par environnement = vrai relais de voix.
    const turn = { turnUrls: 'turn:turn.exemple.fr:3478,turns:turn.exemple.fr:5349', turnUsername: 'classe', turnCredential: 'secret' }
    expect(voiceTurnConfigured(turn)).toBe(true)
    expect(voiceIceServers(turn)).toContainEqual({ urls: ['turn:turn.exemple.fr:3478', 'turns:turn.exemple.fr:5349'], username: 'classe', credential: 'secret' })
    // TURN incomplet = ignoré, jamais d'identifiants partiels envoyés.
    expect(voiceIceServers({ turnUrls: 'turn:x:3478' })).toEqual([{ urls: ['stun:stun.l.google.com:19302'] }])
  })

  it('UNIT-SAAS-VOCAL-07: optionnel, micro jamais demandé avant le clic explicite de jonction', async () => {
    const getUserMedia = vi.fn(async () => { throw new Error('refusé') })
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
    const fetchMock = vi.fn(async () => { throw new Error('ne doit pas être appelé') })
    vi.stubGlobal('fetch', fetchMock)
    const { useVoiceChannel } = await import('~/composables/useVoiceChannel')
    const voice = useVoiceChannel(42)
    // Créer le composable (ouvrir la fenêtre) ne touche ni micro ni réseau.
    expect(getUserMedia).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(voice.state.value).toBe('idle')
    // Quitter sans avoir rejoint ne touche pas la session de classe.
    await voice.leave()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
