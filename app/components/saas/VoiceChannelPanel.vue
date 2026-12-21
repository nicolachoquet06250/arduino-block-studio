<script setup lang="ts">
// Fenêtre du canal vocal de classe (SPEC-82, demande Nicolas
// 2026-12-18) : un carré par utilisateur présent, initiale(s),
// couleur aléatoire de la palette des blocs stable pendant la
// session, contour blanc gras quand la personne parle.
// Strictement optionnel et sans enregistrement : rien ne se passe
// avant le clic explicite « Rejoindre le canal vocal ».
import type { VoiceParticipant } from '#shared/saas/voiceChannel'
import type { VoiceConnectionState } from '~/composables/useVoiceChannel'

const props = defineProps<{
  state: VoiceConnectionState
  participants: VoiceParticipant[]
  selfPeerId?: string | null
  className?: string
  muted?: boolean
  error?: string
  notice?: string
  turnConfigured?: boolean
}>()
const emit = defineEmits<{ start: [], toggleMute: [], leave: [] }>()
const stateLabel = () => ({
  idle: 'Vous n’êtes pas dans le canal vocal.',
  joining: 'Connexion au canal vocal…',
  connected: 'Connecté au canal vocal.',
  'listen-only': 'Connecté en écoute seule (micro non autorisé).',
  closed: 'Canal vocal fermé.',
  error: 'Canal vocal indisponible.',
}[props.state])
const joined = () => props.state === 'connected' || props.state === 'listen-only'
</script>
<template>
  <main :class="$style.wrap" aria-label="Canal vocal de la classe">
    <header :class="$style.head">
      <h1>Canal vocal{{ className ? ` — ${className}` : ' de la classe' }}</h1>
      <p :class="$style.state" role="status" data-voice-state>{{ stateLabel() }}</p>
    </header>

    <p :class="$style.optional">
      Le canal vocal est <strong>strictement optionnel</strong> : personne n’est obligé de l’ouvrir,
      votre micro n’est demandé qu’au clic sur « Rejoindre le canal vocal », et
      <strong>aucun enregistrement audio</strong> n’est réalisé. Quitter le vocal ne quitte pas la session de classe.
    </p>

    <template v-if="!joined()">
      <button type="button" :class="$style.primary" :disabled="state === 'joining'" @click="emit('start')">
        Rejoindre le canal vocal
      </button>
      <p :class="$style.hint">Votre navigateur vous demandera l’autorisation du micro. En cas de refus, vous pourrez écouter sans parler.</p>
    </template>

    <template v-else>
      <p :class="$style.count" role="status">{{ participants.length }} présent(s) dans le canal</p>
      <ul :class="$style.grid" aria-label="Présents dans le canal vocal">
        <li v-for="participant in participants" :key="participant.peerId"
          :class="[$style.tile, participant.speaking && !participant.muted ? $style.speaking : '']"
          :style="{ backgroundColor: participant.color }"
          :data-voice-peer="participant.peerId"
          :data-speaking="participant.speaking && !participant.muted ? 'true' : 'false'"
          :aria-label="`${participant.displayName}${participant.role === 'enseignant' ? ', enseignant' : ''}${participant.speaking && !participant.muted ? ', parle' : ''}${participant.muted ? ', micro coupé' : ''}`">
          <span :class="$style.initials" aria-hidden="true">{{ participant.initials }}</span>
          <span :class="$style.name">
            {{ participant.displayName }}<span v-if="participant.peerId === selfPeerId"> (vous)</span>
          </span>
          <span v-if="participant.role === 'enseignant'" :class="$style.badge">Enseignant</span>
          <span v-if="participant.listenOnly" :class="$style.badge">Écoute seule</span>
          <span v-else-if="participant.muted" :class="$style.badge">Micro coupé</span>
        </li>
      </ul>
      <div :class="$style.controls">
        <button v-if="state === 'connected'" type="button" :class="$style.primary" @click="emit('toggleMute')">
          {{ muted ? 'Rétablir mon micro' : 'Couper mon micro' }}
        </button>
        <button type="button" :class="$style.leave" @click="emit('leave')">Quitter le canal vocal</button>
      </div>
      <p v-if="!turnConfigured" :class="$style.hint">
        Relais vocal (TURN) non configuré : la voix passe en direct entre navigateurs, ce qui peut
        échouer sur certains réseaux filtrés (voir documentation).
      </p>
    </template>

    <p v-if="notice" :class="$style.notice" role="status">{{ notice }}</p>
    <p v-if="error" :class="$style.error" role="alert">{{ error }}</p>
  </main>
</template>
<style module>
/* Conteneur plat (jamais de cartes imbriquées) : seuls les carrés
   participants portent une couleur, celle des blocs. */
.wrap { display: grid; gap: 16px; padding: 22px; max-width: 760px; margin: 0 auto; color: var(--saas-fg, #e6f4f1); }
.head { display: grid; gap: 6px; }
.head h1 { font-size: 22px; }
.state { color: var(--saas-link, var(--abs-accent-soft)); font-weight: 700; }
.optional { color: var(--saas-label, var(--abs-line)); line-height: 1.55; }
.hint { color: var(--saas-muted, var(--abs-muted)); font-size: 14px; line-height: 1.5; }
.count { color: var(--saas-muted, var(--abs-muted)); }
.grid { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); }
.tile { aspect-ratio: 1; border-radius: 14px; display: grid; place-content: center; justify-items: center; gap: 6px; padding: 12px; text-align: center; color: var(--abs-on-accent); outline: 4px solid transparent; outline-offset: 2px; transition: outline-color .12s ease; }
.tile.speaking { outline: 5px solid var(--abs-surface); box-shadow: 0 0 0 2px rgba(255, 255, 255, .35), 0 10px 28px rgba(0, 0, 0, .45); }
.initials { font-size: 44px; font-weight: 900; line-height: 1; text-shadow: 0 2px 10px rgba(0, 0, 0, .35); }
.name { font-weight: 700; font-size: 14px; overflow-wrap: anywhere; }
.badge { font-size: 12px; font-weight: 800; background: rgba(2, 6, 23, .55); border-radius: 999px; padding: 3px 9px; }
.controls { display: flex; gap: 10px; flex-wrap: wrap; }
.primary { background: var(--abs-brand); color: var(--abs-on-accent); font-weight: 800; border-radius: 10px; padding: 12px 20px; min-height: 48px; border: 0; cursor: pointer; justify-self: start; }
.primary:disabled { opacity: .6; cursor: wait; }
.leave { border: 1px solid #7f1d1d; color: #fca5a5; background: transparent; border-radius: 10px; padding: 12px 18px; min-height: 48px; cursor: pointer; font-weight: 700; }
.notice { color: var(--saas-link, var(--abs-accent-soft)); }
.error { color: #fca5a5; }
</style>
