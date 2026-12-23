<script setup lang="ts">
// Fenêtre séparée du canal vocal de classe (SPEC-82) : ouverte par
// window.open depuis le dashboard (enseignant ou élève en session
// active). Strictement optionnelle : ouvrir cette fenêtre ne demande
// pas le micro ; seul le clic « Rejoindre le canal vocal » le fait.
// Fermer la fenêtre ou quitter le vocal ne quitte pas la session.
import { onBeforeUnmount, onMounted } from 'vue'
import { usePublicTheme } from '~/composables/usePublicTheme'
import { useVoiceChannel } from '~/composables/useVoiceChannel'

useSeoMeta({ title: 'Canal vocal de la classe — ArduinoBlock Studio' })
const { theme } = usePublicTheme()
const route = useRoute()
const sessionId = Number(route.query.session) || null
const voice = useVoiceChannel(sessionId)

function onBeforeUnload() { void voice.leave() }
onMounted(async () => {
  window.addEventListener('beforeunload', onBeforeUnload)
  // Cet aperçu facultatif ne crée aucun pair et ne demande pas le micro.
  const info = await $fetch<{ className: string, turnConfigured: boolean }>('/api/me/class-session/voice/info', {
    query: { sessionId: sessionId ?? undefined },
  }).catch(() => null)
  if (info && voice.state.value === 'idle') {
    voice.className.value = info.className
    voice.turnConfigured.value = info.turnConfigured
  }
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
async function leaveAndClose() {
  await voice.leave()
  window.close()
}
</script>
<template>
  <div class="figmaPublic" :data-theme="theme">
    <VoiceChannelPanel
      :state="voice.state.value" :participants="voice.participants.value"
      :self-peer-id="voice.selfPeerId.value" :class-name="voice.className.value"
      :muted="voice.muted.value" :error="voice.error.value" :notice="voice.notice.value"
      :turn-configured="voice.turnConfigured.value"
      @start="voice.start" @toggle-mute="voice.toggleMute" @leave="leaveAndClose" />
  </div>
</template>
