<script setup lang="ts">
// Fenêtre séparée du canal vocal de classe (SPEC-82) : ouverte par
// window.open depuis le dashboard (enseignant ou élève en session
// active). Strictement optionnelle : ouvrir cette fenêtre ne demande
// pas le micro ; seul le clic « Rejoindre le canal vocal » le fait.
// Fermer la fenêtre ou quitter le vocal ne quitte pas la session.
import { onBeforeUnmount, onMounted } from 'vue'
import { useVoiceChannel } from '~/composables/useVoiceChannel'

useSeoMeta({ title: 'Canal vocal de la classe — ArduinoBlock Studio' })
const route = useRoute()
const sessionId = Number(route.query.session) || null
const voice = useVoiceChannel(sessionId)

function onBeforeUnload() { void voice.leave() }
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
async function leaveAndClose() {
  await voice.leave()
  window.close()
}
</script>
<template>
  <div :class="$style.page">
    <VoiceChannelPanel
      :state="voice.state.value" :participants="voice.participants.value"
      :self-peer-id="voice.selfPeerId.value" :class-name="voice.className.value"
      :muted="voice.muted.value" :error="voice.error.value" :notice="voice.notice.value"
      :turn-configured="voice.turnConfigured.value"
      @start="voice.start" @toggle-mute="voice.toggleMute" @leave="leaveAndClose" />
  </div>
</template>
<style module>
.page {
  --saas-bg: var(--abs-bg); --saas-fg: var(--abs-text); --saas-muted: var(--abs-muted);
  --saas-label: var(--abs-line); --saas-link: var(--abs-accent-soft);
  min-height: 100svh; background: var(--saas-bg); color: var(--saas-fg);
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
}
</style>
