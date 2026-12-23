import { onMounted, onScopeDispose, ref, type Ref } from 'vue'

interface Recognition {
  lang: string
  interimResults: boolean
  onstart: () => void
  onresult: (event: { results: SpeechRecognitionResultList }) => void
  onerror: (event: { error: string }) => void
  onend: () => void
  start(): void
  stop(): void
  abort(): void
}
type Engine = new () => Recognition

export function useAgentDictation(prompt: Ref<string>) {
  const available = ref(false)
  const listening = ref(false)
  const status = ref('')
  let engine: Engine | undefined
  let current: Recognition | undefined
  let approved = false
  let timeout: ReturnType<typeof setTimeout> | undefined

  function cancelDictation() {
    const session = current
    current = undefined
    clearTimeout(timeout)
    listening.value = false
    status.value = ''
    session?.abort()
  }
  function hide() {
    if (document.hidden) cancelDictation()
  }
  onMounted(() => {
    const browser = window as Window & { SpeechRecognition?: Engine, webkitSpeechRecognition?: Engine }
    engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
    available.value = !!engine
    document.addEventListener('visibilitychange', hide)
  })
  onScopeDispose(() => {
    cancelDictation()
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hide)
  })

  function toggleDictation() {
    if (!engine) return
    if (!approved) {
      approved = window.confirm('Pour transcrire ta voix, le navigateur peut transmettre l’audio à son service de reconnaissance vocale, même avec l’IA locale. Tu pourras corriger le texte avant de l’envoyer. Activer la dictée ?')
      if (!approved) return
    }
    function fail(message: string) {
      cancelDictation()
      status.value = message
    }
    try {
      if (current) {
        clearTimeout(timeout)
        status.value = 'Fin de la dictée…'
        timeout = setTimeout(() => fail('La transcription a expiré.'), 5000)
        current.stop()
        return
      }
      const session = new engine()
      current = session
      session.lang = 'fr-FR'
      session.interimResults = true
      listening.value = true
      status.value = 'Activation du micro…'
      let transcript = ''
      session.onstart = () => {
        if (current === session) status.value = 'Écoute en cours…'
      }
      session.onresult = ({ results }) => {
        if (current !== session) return
        transcript = Array.from(results, result => result[0]?.transcript.trim()).join(' ').trim()
        status.value = 'Dictée en cours… ' + transcript
      }
      session.onerror = ({ error }) => {
        if (current !== session) return
        const messages: Record<string, string> = {
          'not-allowed': 'Accès au micro refusé. Vérifie les autorisations du site.',
          'audio-capture': 'Microphone indisponible.',
          'no-speech': 'Aucune parole détectée. Réessaie.',
          network: 'Service vocal inaccessible. Vérifie ta connexion.',
        }
        fail(messages[error] ?? 'Dictée indisponible. Tu peux écrire ton message.')
      }
      session.onend = () => {
        if (current !== session) return
        current = undefined
        cancelDictation()
        if (!transcript) {
          status.value = 'Aucune parole détectée. Réessaie.'
          return
        }
        const prefix = prompt.value && !/\s$/.test(prompt.value) ? ' ' : ''
        const combined = prompt.value + prefix + transcript
        prompt.value = combined.slice(0, 1000)
        if (combined.length > 1000) status.value = 'Dictée tronquée à 1 000 caractères.'
      }
      timeout = setTimeout(() => fail('Temps de dictée dépassé. Réessaie.'), 60000)
      session.start()
    } catch {
      fail('Démarrage ou arrêt du micro impossible. Tu peux écrire ton message.')
    }
  }
  return { available, listening, status, toggleDictation, cancelDictation }
}
