<script setup lang="ts">
import { computed } from 'vue'
import VoiceIcon from './VoiceIcon.vue'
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
const joined = computed(() => props.state === 'connected' || props.state === 'listen-only')
const status = computed(() => ({
  idle: '', joining: 'Connexion…', connected: 'Connecté', 'listen-only': 'Écoute seule',
  closed: 'Canal vocal fermé', error: 'Canal vocal indisponible',
})[props.state])
const tiles = computed(() => props.participants.map(peer => ({
  ...peer,
  speaking: peer.speaking && !peer.muted && !peer.listenOnly,
})))
const levels = [6, 14, 24, 12, 30, 18, 8, 14, 20]
</script>
<template>
  <main :class="$style.wrap" aria-label="Canal vocal de la classe">
    <header :class="$style.head">
      <span :class="$style.logo"><VoiceIcon name="audio-lines" /></span>
      <div :class="$style.title">
        <h1>Canal vocal</h1>
        <p v-if="className">{{ /^classe\b/i.test(className) ? className : 'Classe ' + className }}</p>
      </div>
      <span role="status" data-voice-state :class="joined ? $style.online : $style.status">{{ status }}</span>
    </header>
    <section :class="$style.content">
      <template v-if="joined">
        <div :class="$style.meta">
          <strong><VoiceIcon name="users" />{{ tiles.length }} participant{{ tiles.length > 1 ? 's' : '' }}</strong>
          <span><VoiceIcon name="shield-check" />Aucun enregistrement</span>
        </div>
        <ul :class="$style.grid" aria-label="Présents dans le canal vocal">
          <li v-for="peer in tiles" :key="peer.peerId" :data-voice-peer="peer.peerId"
            :data-speaking="String(peer.speaking)" :class="[$style.tile, { [$style.speaking]: peer.speaking }]">
            <span :class="[$style.badge, { [$style.off]: peer.muted || peer.listenOnly }]">
              <VoiceIcon :name="peer.listenOnly ? 'headphones' : peer.muted ? 'mic-off' : peer.speaking ? 'audio-lines' : 'mic'" />
            </span>
            <div :class="$style.avatar" aria-hidden="true">
              {{ peer.initials }}
              <span v-for="side in (peer.speaking ? 2 : 0)" :key="side" :class="$style.wave">
                <i v-for="(level, index) in levels" :key="index" :style="{ height: level + 'px' }" />
              </span>
            </div>
            <strong :class="$style.name" :title="peer.displayName">{{ peer.displayName }}{{ peer.peerId === selfPeerId ? ' (vous)' : '' }}</strong>
            <div :class="$style.role">
              <span>{{ peer.role === 'enseignant' ? 'Enseignant' : 'Élève' }}</span>
              <template v-if="peer.listenOnly || peer.muted || peer.speaking">
                · <span>{{ peer.listenOnly ? 'Écoute seule' : peer.muted ? 'Micro coupé' : 'Parle' }}</span>
              </template>
            </div>
          </li>
        </ul>
      </template>
      <div v-else :class="$style.intro">
        <span :class="$style.headphones"><VoiceIcon name="headphones" /></span>
        <h2>Rejoindre le canal vocal ?</h2>
        <p>La participation est facultative. Vous pouvez rester dans la classe sans rejoindre le canal vocal. Votre navigateur vous demandera l’accès au micro uniquement si vous rejoignez le canal.</p>
        <strong>Aucun enregistrement audio</strong>
      </div>
      <p v-if="notice" role="status" :class="$style.message">{{ notice }}</p>
      <p v-if="error" role="alert" :class="$style.message">{{ error }}</p>
      <p v-if="!turnConfigured && (joined || className)" :class="$style.warning">
        <VoiceIcon name="triangle-alert" />Sans relais TURN, certains réseaux peuvent bloquer les échanges audio.
      </p>
    </section>
    <footer :class="$style.bar">
      <div :class="$style.controls">
        <button v-if="!joined" :class="$style.start" :disabled="state === 'joining'" @click="emit('start')">
          <VoiceIcon name="mic" />Rejoindre le canal vocal
        </button>
        <button v-else-if="state === 'connected'" @click="emit('toggleMute')">
          <VoiceIcon :name="muted ? 'mic-off' : 'mic'" />{{ muted ? 'Rétablir mon micro' : 'Couper mon micro' }}
        </button>
        <button :class="joined ? $style.leave : $style.stay" :disabled="state === 'joining'" @click="emit('leave')">
          <VoiceIcon v-if="joined" name="phone-off" />{{ joined ? 'Quitter le canal vocal' : 'Rester dans la classe' }}
        </button>
      </div>
      <p>{{ joined ? 'Quitter le canal vocal ne vous déconnecte pas de la classe.' : 'Le canal vocal est indépendant de la session de classe.' }}</p>
    </footer>
  </main>
</template>
<style module>
.wrap {
  --panel: light-dark(#fff, #121d32);
  --secondary: light-dark(#53657c, #a4b4cd);
  --rule: light-dark(#e2e8f0, #243049);
  --brand: light-dark(#00777c, #40ded1);
  --pad: 28px;
  max-width: 760px; margin: auto; min-height: 100dvh;
  display: flex; flex-direction: column; color: light-dark(#0f172a, #f1f5f9);
  font-size: 14px; font-weight: 500;
}
.wrap :is(h1,h2,p,ul) { margin: 0; }
.head, .online, .meta, .meta > *, .warning, .controls, .controls button {
  display: flex; align-items: center; gap: 10px;
}
.head { min-height: 94px; padding: 14px var(--pad); border-bottom: 1px solid var(--rule); gap: 14px; }
.logo, .headphones, .avatar, .badge {
  display: grid; place-items: center; border-radius: 50%; flex: none;
}
.logo, .headphones { background: light-dark(#d8f4f0,#103337); color: var(--brand); }
.logo { width: 48px; height: 48px; border-radius: 14px; font-size: 28px; }
.title { flex: 1; min-width: 0; overflow-wrap: anywhere; padding-bottom: 5px; }
.title h1 { font-size: 24px; line-height: 35px; }
.title p, .status, .meta, .role, .intro p, .bar p { color: var(--secondary); }
.online {
  min-width: 125px; padding: 8px 16px; border-radius: 30px; justify-content: center;
  font-weight: 600; background: light-dark(#dcf7ed,#10302e); color: light-dark(#056045,#75eec9);
}
.online::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: light-dark(#07966c,#45e2ae); }
.content { flex: 1; padding: 0 var(--pad) 17px; display: flex; flex-direction: column; }
.meta { min-height: 58px; justify-content: space-between; font-size: 13px; flex-wrap: wrap; padding: 10px 0; }
.meta strong { font-size: 15px; color: light-dark(#0f172a,#f1f5f9); font-weight: 600; }
.meta [aria-hidden], .warning [aria-hidden] { font-size: 17px; color: var(--secondary); }
.grid { list-style: none; flex: 1; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; padding: 0; min-height: 364px; }
.tile {
  --avatar: #5ce6d0; --letter: #0b514a; --active: #114842;
  background: light-dark(#def4ef,#132e35); position: relative; border-radius: 18px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  text-align: center; padding: 20px 10px 24px; min-height: 176px;
}
.tile:nth-child(4n+2) { --avatar: #c4b5fd; --letter: #432486; --active: #443774; background: light-dark(#eeeafa,#27233f); }
.tile:nth-child(4n+3) { --avatar: #93c5fd; --letter: #163d74; --active: #1c4876; background: light-dark(#e1edfc,#192c47); }
.tile:nth-child(4n) { --avatar: #ffbf94; --letter: #783417; --active: #74381d; background: light-dark(#faece5,#332634); }
.tile.speaking { outline: 4px solid white; outline-offset: -4px; background: var(--active); color: white; }
.speaking .role { color: #e4e9ff; }
.badge { position: absolute; top: 14px; right: 14px; width: 32px; height: 32px; font-size: 18px; background: light-dark(white,#0f192a); color: var(--secondary); }
.speaking .badge { background: white; color: #0f172a; }
.badge.off { background: light-dark(#ffe0e4,#55283b); color: light-dark(#bf2441,#ffabb4); }
.avatar { position: relative; background: var(--avatar); color: var(--letter); width: 68px; height: 68px; font-size: 28px; font-weight: 700; }
.wave { position: absolute; left: calc(100% + 20px); display: flex; align-items: center; gap: 4px; }
.wave:last-child { left: auto; right: calc(100% + 20px); }
.wave i { width: 3px; background: var(--avatar); border-radius: 2px; }
.name { margin-top: 12px; font-size: 17px; overflow-wrap: anywhere; max-width: 100%; }
.role { margin-top: 3px; }
.role span { margin-inline: 3px; }
.tile:only-child { grid-column: 1/-1; padding-bottom: 36px; }
.tile:only-child .avatar { width: 116px; height: 116px; font-size: 46px; }
.tile:only-child .name { font-size: 22px; margin-top: 26px; }
.tile:only-child .role { margin-top: 6px; }
.headphones { width: 80px; height: 80px; font-size: 36px; }
.intro {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  flex: 1; margin-top: 28px; padding: 36px 16px; min-height: 394px; text-align: center;
  background: var(--panel); border: 1px solid var(--rule); border-radius: 18px;
}
.intro h2 { font-size: 26px; margin-top: 26px; }
.intro p { margin-top: 18px; font-size: 15px; line-height: 24px; font-weight: 400; max-width: 476px; }
.intro strong { color: var(--brand); font-weight: 600; margin-top: 39px; }
.content .warning, .content .message { margin-top: 15px; padding: 9px 15px; border-radius: 9px; font-size: 13px; }
.warning { background: light-dark(#fff3dc,#231f21); color: light-dark(#824706,#f5cc94); }
.warning [aria-hidden] { color: light-dark(#975307,#f7c581); }
.message { background: var(--panel); }
.bar { position: sticky; bottom: 0; padding: 18px var(--pad); text-align: center; background: var(--panel); border-top: 1px solid var(--rule); }
.controls { justify-content: center; gap: 26px; }
.controls button {
  justify-content: center; width: 236px; min-height: 48px; padding: 8px; border: 0; border-radius: 12px;
  background: light-dark(#007e83,#53dfce); color: light-dark(white,#092a2d);
  font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
}
.controls button:hover { filter: brightness(.94); }
.controls button:disabled { opacity: .6; cursor: wait; }
.controls [aria-hidden] { font-size: 20px; }
.controls:has(.start) { gap: 12px; }
.controls .start { width: 292px; }
.controls .stay { width: 264px; color: inherit; background: var(--bg); }
.controls .leave { width: 222px; color: light-dark(#b6223b,#ff9da8); background: light-dark(#ffe6e8,#3b1e2b); }
.bar p { margin-top: 12px; line-height: 19px; font-size: 13px; font-weight: 400; }
@media (max-width: 650px) {
  .wrap { --pad: 14px; }
  .head { gap: 8px; min-height: 76px; }
  .title h1 { font-size: 19px; line-height: 26px; }
  .logo { width: 36px; height: 36px; font-size: 22px; }
  .online { min-width: auto; font-size: 12px; padding: 7px 10px; gap: 5px; }
  .grid { grid-template-columns: 1fr; min-height: 280px; }
  .intro { min-height: 0; margin-top: 15px; padding: 22px 14px; }
  .intro h2 { font-size: 21px; margin-top: 14px; }
  .intro strong { margin-top: 16px; }
  .controls, .controls:has(.start) { gap: 8px; }
  .controls button { font-size: 14px; gap: 6px; }
  .bar { padding-block: 12px; }
}
@media (max-width: 370px) {
  .wave { transform: scaleX(.7); }
}
</style>
