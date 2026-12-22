<script setup lang="ts">
import { nextTick, ref, watch, onUnmounted } from 'vue'
import { useSerialMonitorStore, SERIAL_BAUD_RATES, type SerialLineEnding } from '~/stores/serialMonitor'
import { useUsbUploaderStore } from '~/stores/usbUploader'

const monitor = useSerialMonitorStore()
const usb = useUsbUploaderStore()
const log = ref<HTMLElement | null>(null)
const follow = ref(true)
const endings: { value: SerialLineEnding; label: string }[] = [
  { value: '', label: 'Sans fin de ligne' },
  { value: '\n', label: 'LF (\\n)' },
  { value: '\r', label: 'CR (\\r)' },
  { value: '\r\n', label: 'CRLF (\\r\\n)' },
]
watch(() => monitor.entries.length, async () => {
  await nextTick()
  if (follow.value && log.value) log.value.scrollTop = log.value.scrollHeight
})
onUnmounted(() => { void monitor.disconnect() })
</script>

<template>
  <section id="serial-monitor" :class="$style.panel" aria-label="Moniteur série USB">
    <div :class="$style.heading">
      <h3><i class="fa-solid fa-terminal" aria-hidden="true" /> Moniteur série USB</h3>
      <span :class="[$style.status, monitor.connected && $style.online]">{{ monitor.connected ? 'Connecté' : monitor.status === 'connecting' ? 'Connexion…' : 'Déconnecté' }}</span>
    </div>
    <p :class="$style.help">Carte physique · Web Serial · communication UART. Le simulateur est indépendant.</p>
    <p v-if="!monitor.supported" :class="$style.warning" role="status">
      Web Serial indisponible : navigateur Chromium sur HTTPS/localhost requis.
    </p>
    <div :class="$style.connection">
      <span :class="$style.port">{{ usb.selected ? usb.portLabel : 'Aucun port USB autorisé' }}</span>
      <button id="serial-choose" type="button" :disabled="monitor.connected || monitor.status === 'connecting' || usb.uploading || !monitor.supported"
        :class="$style.secondary" @click="usb.choosePort()">Sélectionner</button>
      <label for="serial-baud">Débit</label>
      <select id="serial-baud" v-model.number="monitor.baudRate" :disabled="monitor.connected || monitor.status === 'connecting'">
        <option v-for="rate in SERIAL_BAUD_RATES" :key="rate" :value="rate">{{ rate }}</option>
      </select>
    </div>
    <div :class="$style.actions">
      <button id="serial-connect" type="button" :class="$style.primary"
        :disabled="!usb.selected || !monitor.supported || usb.uploading || monitor.status === 'connecting' || monitor.connected" @click="monitor.connect()">
        <i class="fa-solid fa-plug" aria-hidden="true" /> Connecter
      </button>
      <button id="serial-disconnect" type="button" :class="$style.secondary"
        :disabled="!monitor.connected" @click="monitor.disconnect()">Déconnecter</button>
      <button id="usb-serial-clear" type="button" :class="$style.secondary" @click="monitor.clear()">Effacer</button>
    </div>
    <p v-if="monitor.error" :class="$style.warning" role="alert">{{ monitor.error }}</p>
    <div ref="log" id="serial-log" :class="$style.log" role="log" aria-label="Messages série reçus" aria-live="off">
      <div v-for="entry in monitor.entries" :key="entry.id" :class="[$style.line, entry.direction === 'out' && $style.sent, entry.direction === 'system' && $style.system]">
        <time :datetime="new Date(entry.time).toISOString()">{{ new Date(entry.time).toLocaleTimeString('fr-FR') }}</time>
        <span>{{ entry.direction === 'out' ? '→' : entry.direction === 'in' ? '←' : '•' }}</span>
        <span>{{ entry.text || ' ' }}</span>
      </div>
      <span v-if="!monitor.entries.length" :class="$style.help">Les messages reçus apparaîtront ici.</span>
    </div>
    <form :class="$style.command" @submit.prevent="monitor.send()">
      <input id="serial-input" v-model="monitor.input" :disabled="!monitor.connected" maxlength="4096"
        aria-label="Commande à envoyer à l'Arduino" placeholder="Commande série…" autocomplete="off" />
      <button type="submit" :disabled="!monitor.connected" :class="$style.primary">Envoyer</button>
    </form>
    <div :class="$style.options">
      <label for="serial-ending">Fin de ligne</label>
      <select id="serial-ending" v-model="monitor.lineEnding">
        <option v-for="ending in endings" :key="ending.label" :value="ending.value">{{ ending.label }}</option>
      </select>
      <label :class="$style.follow"><input v-model="follow" type="checkbox" /> Défiler</label>
    </div>
    <p v-if="usb.monitorActive" :class="$style.help">Le téléversement USB est désactivé tant que le moniteur utilise le port.</p>
  </section>
</template>

<style module>
.panel { display:flex; flex:1; min-height:0; flex-direction:column; gap:12px; overflow:hidden; padding:12px; background:var(--abs-surface); color: var(--abs-muted); font-size:var(--text-xs); }
.heading { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.heading h3 { display:flex; align-items:center; gap:8px; font-weight:var(--font-weight-semibold); }
.heading i { color:var(--abs-accent); }
.status { color:var(--abs-muted); font-size:10px; }
.online { color:var(--abs-success); }
.help { color:var(--abs-muted); font-size:11px; }
.warning { color:var(--abs-amber-soft); overflow-wrap:anywhere; }
.connection,.actions,.command,.options { display:flex; align-items:center; flex-wrap:wrap; gap:7px; }
.connection { padding:10px; border:1px solid var(--abs-surface-2); border-radius:var(--radius-lg); background:var(--abs-bg); }
.port { min-width:0; flex:1 1 120px; overflow:hidden; text-overflow:ellipsis; }
.connection label,.options label { color:var(--abs-muted); }
.connection select,.options select,.command input { min-width:0; padding:7px; border:1px solid var(--abs-surface-2); border-radius:var(--radius-md); background:var(--abs-bg); color:var(--abs-text); }
.primary,.secondary { display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:7px 10px; border-radius:var(--radius-md); font-size:var(--text-xs); }
.primary { background:var(--abs-accent); color:var(--color-white); }
.secondary { background:var(--abs-line); color: var(--abs-muted); border:1px solid var(--abs-surface-2); }
.primary:hover { background:var(--abs-accent); }
.secondary:hover { background:var(--abs-surface-2); }
.panel button:disabled { opacity:.45; cursor:not-allowed; }
.log { flex:1; min-height:130px; overflow:auto; padding:10px; border:1px solid var(--abs-line); border-radius:var(--radius-md); background:var(--abs-bg); font-family:var(--font-mono); user-select:text; }
.line { display:flex; gap:6px; padding:2px 0; overflow-wrap:anywhere; color:var(--abs-success); }
.line time { flex-shrink:0; color:var(--abs-muted); }
.line.sent { color:var(--color-blue-400); }
.line.system { color:var(--abs-muted); }
.command input { flex:1; }
.options { justify-content:space-between; }
.follow { display:inline-flex; align-items:center; gap:4px; }
.follow input { accent-color:var(--abs-accent); }
</style>
