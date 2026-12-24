// Canal vocal de classe (SPEC-82, ADR-0039) : WebRTC en maillage,
// signalisation par le serveur de l'app (SSE présence/signaux + POST),
// relais TURN seulement s'il est configuré côté serveur.
// STRICTEMENT OPTIONNEL : ce composable ne demande le micro que dans
// start(), appelé par le clic explicite « Rejoindre le canal vocal »
// de la fenêtre séparée. Le créer, rejoindre la session de classe ou
// ouvrir la fenêtre ne touche jamais au micro. Quitter le vocal
// (leave) ne quitte pas la session. Aucun enregistrement audio.
import { computed, onScopeDispose, ref } from 'vue'
import { nextSpeakingState, rmsLevel, type VoiceParticipant } from '#shared/saas/voiceChannel'

export type VoiceConnectionState = 'idle' | 'joining' | 'connected' | 'listen-only' | 'closed' | 'error'

interface JoinResponse {
  peer: VoiceParticipant
  participants: VoiceParticipant[]
  sessionId: number
  className: string
  role: 'enseignant' | 'eleve'
  iceServers: RTCIceServer[]
  turnConfigured: boolean
}

export function useVoiceChannel(sessionId?: number | null) {
  const state = ref<VoiceConnectionState>('idle')
  const error = ref('')
  const notice = ref('')
  const participants = ref<VoiceParticipant[]>([])
  const selfPeerId = ref<string | null>(null)
  const className = ref('')
  const role = ref<'enseignant' | 'eleve' | null>(null)
  const muted = ref(false)
  const speaking = ref(false)
  const turnConfigured = ref(false)
  const joined = computed(() => state.value === 'connected' || state.value === 'listen-only')

  let localStream: MediaStream | null = null
  let events: EventSource | null = null
  let iceServers: RTCIceServer[] = []
  const peers = new Map<string, RTCPeerConnection>()
  const remoteAudios = new Map<string, HTMLAudioElement>()
  let audioContext: AudioContext | null = null
  let vadTimer: ReturnType<typeof setInterval> | null = null
  let lastSentSpeaking = false

  async function post(path: string, body: unknown) {
    const response = await fetch(path, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data?.statusMessage ?? 'Canal vocal indisponible.')
    return data
  }
  function sendState() {
    if (!selfPeerId.value) return
    lastSentSpeaking = speaking.value
    post('/api/me/class-session/voice/state', { peerId: selfPeerId.value, muted: muted.value, speaking: speaking.value }).catch(() => {})
  }
  function sendSignal(to: string, type: string, payload: unknown) {
    if (!selfPeerId.value) return
    post('/api/me/class-session/voice/signal', { peerId: selfPeerId.value, to, type, payload }).catch(() => {})
  }

  function ensurePeerConnection(peerId: string): RTCPeerConnection {
    let pc = peers.get(peerId)
    if (pc) return pc
    pc = new RTCPeerConnection({ iceServers })
    peers.set(peerId, pc)
    if (localStream) for (const track of localStream.getAudioTracks()) pc.addTrack(track, localStream)
    else pc.addTransceiver('audio', { direction: 'recvonly' })
    pc.onicecandidate = (event) => {
      if (event.candidate) sendSignal(peerId, 'ice', event.candidate.toJSON())
    }
    pc.ontrack = (event) => {
      let audio = remoteAudios.get(peerId)
      if (!audio) {
        audio = document.createElement('audio')
        audio.autoplay = true
        audio.dataset.voiceAudio = peerId
        document.body.appendChild(audio)
        remoteAudios.set(peerId, audio)
      }
      audio.srcObject = event.streams[0] ?? new MediaStream([event.track])
      audio.play().catch(() => { /* l'utilisateur a cliqué : lecture normalement autorisée */ })
    }
    pc.onconnectionstatechange = () => {
      if (pc && ['failed', 'closed'].includes(pc.connectionState)) closePeer(peerId)
    }
    return pc
  }
  function closePeer(peerId: string) {
    peers.get(peerId)?.close()
    peers.delete(peerId)
    const audio = remoteAudios.get(peerId)
    if (audio) { audio.srcObject = null; audio.remove(); remoteAudios.delete(peerId) }
  }
  async function offerTo(peerId: string) {
    const pc = ensurePeerConnection(peerId)
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    sendSignal(peerId, 'offer', { type: offer.type, sdp: offer.sdp })
  }
  async function handleSignal(from: string, type: string, payload: any) {
    if (from === selfPeerId.value) return
    const pc = ensurePeerConnection(from)
    try {
      if (type === 'offer') {
        await pc.setRemoteDescription(payload)
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        sendSignal(from, 'answer', { type: answer.type, sdp: answer.sdp })
      } else if (type === 'answer') {
        await pc.setRemoteDescription(payload)
      } else if (type === 'ice' && payload?.candidate) {
        await pc.addIceCandidate(payload)
      }
    } catch { /* candidat ou description périmé : la reconnexion repassera par la présence */ }
  }
  function syncPresence(list: VoiceParticipant[]) {
    participants.value = list
    const present = new Set(list.map(p => p.peerId))
    for (const peerId of [...peers.keys()]) if (!present.has(peerId)) closePeer(peerId)
  }

  function startVad() {
    if (!localStream || typeof AudioContext === 'undefined') return
    audioContext = new AudioContext()
    audioContext.resume().catch(() => {})
    const source = audioContext.createMediaStreamSource(localStream)
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = 512
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    vadTimer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples as Float32Array<ArrayBuffer>)
      const next = nextSpeakingState(speaking.value, rmsLevel(samples), muted.value)
      if (next !== speaking.value) {
        speaking.value = next
        // Reflet local immédiat, diffusion aux autres écrans.
        participants.value = participants.value.map(p =>
          p.peerId === selfPeerId.value ? { ...p, speaking: next, muted: muted.value } : p)
        if (next !== lastSentSpeaking) sendState()
      }
    }, 120)
  }

  /**
   * Seul point d'accès au micro, sur clic explicite. Micro refusé ou
   * absent = écoute seule possible, jamais bloquant pour la classe.
   */
  async function start() {
    if (joined.value || state.value === 'joining') return
    state.value = 'joining'; error.value = ''; notice.value = ''
    let listenOnly = false
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      })
    } catch {
      listenOnly = true
      notice.value = 'Micro refusé ou absent : vous rejoignez en écoute seule. Vous pourrez autoriser le micro dans votre navigateur puis rouvrir le canal.'
    }
    try {
      const joinedData = await post('/api/me/class-session/voice/join', {
        sessionId: sessionId ?? undefined, listenOnly,
      }) as JoinResponse
      selfPeerId.value = joinedData.peer.peerId
      className.value = joinedData.className
      role.value = joinedData.role
      iceServers = joinedData.iceServers ?? []
      turnConfigured.value = !!joinedData.turnConfigured
      syncPresence(joinedData.participants)
      events = new EventSource(`/api/me/class-session/voice/events?peerId=${encodeURIComponent(selfPeerId.value)}`)
      events.addEventListener('welcome', (event) => {
        const data = JSON.parse((event as MessageEvent).data)
        syncPresence(data.participants)
        // Le nouvel arrivant appelle les présents : pas de collision d'offres.
        for (const participant of data.participants as VoiceParticipant[])
          if (participant.peerId !== selfPeerId.value) offerTo(participant.peerId).catch(() => {})
      })
      events.addEventListener('presence', (event) => {
        syncPresence(JSON.parse((event as MessageEvent).data).participants)
      })
      events.addEventListener('signal', (event) => {
        const data = JSON.parse((event as MessageEvent).data)
        handleSignal(data.from, data.type, data.payload)
      })
      events.addEventListener('closed', (event) => {
        const data = JSON.parse((event as MessageEvent).data)
        notice.value = data.reason ?? 'Le canal vocal est fermé.'
        teardown('closed')
      })
      events.addEventListener('replaced', () => {
        notice.value = 'Le canal vocal a été rouvert dans une autre fenêtre : celle-ci est déconnectée.'
        teardown('closed')
      })
      events.onerror = () => {
        if (joined.value) notice.value = 'Connexion au canal vocal interrompue : tentative de reconnexion automatique du flux de présence…'
      }
      state.value = listenOnly ? 'listen-only' : 'connected'
      if (!listenOnly) startVad()
      sendState()
    } catch (e: any) {
      localStream?.getTracks().forEach(track => track.stop())
      localStream = null
      state.value = 'error'
      error.value = e?.message ?? 'Canal vocal indisponible.'
    }
  }

  function toggleMute() {
    if (!localStream) return
    muted.value = !muted.value
    for (const track of localStream.getAudioTracks()) track.enabled = !muted.value
    if (muted.value) speaking.value = false
    participants.value = participants.value.map(p =>
      p.peerId === selfPeerId.value ? { ...p, muted: muted.value, speaking: speaking.value } : p)
    sendState()
  }

  function teardown(nextState: VoiceConnectionState) {
    if (vadTimer) clearInterval(vadTimer)
    vadTimer = null
    audioContext?.close().catch(() => {})
    audioContext = null
    for (const peerId of [...peers.keys()]) closePeer(peerId)
    events?.close(); events = null
    localStream?.getTracks().forEach(track => track.stop())
    localStream = null
    speaking.value = false
    state.value = nextState
  }
  /** Quitter le vocal uniquement : la session de classe continue. */
  async function leave() {
    const peerId = selfPeerId.value
    teardown('idle')
    participants.value = []
    selfPeerId.value = null
    if (peerId) {
      try {
        await fetch('/api/me/class-session/voice/leave', {
          method: 'POST', credentials: 'same-origin', keepalive: true,
          headers: { 'content-type': 'application/json' }, body: JSON.stringify({ peerId }),
        })
      } catch { /* la fermeture du flux SSE retire aussi le pair côté serveur */ }
    }
  }

  // Nettoyage lié au cycle de vie du composant (timers, flux, micro).
  onScopeDispose(() => { if (joined.value) void leave() })

  return {
    state, error, notice, participants, selfPeerId, className, role,
    muted, speaking, turnConfigured, joined, start, toggleMute, leave,
  }
}
