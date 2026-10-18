<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { useDebuggerStore } from '@/stores/debugger'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
const debug = useDebuggerStore()
const workspace = useWorkspaceStore()
const simulator = useSimulatorStore()
const breakpointCount = computed(() => debug.breakpointIds.length)
async function navigate(id: string) {
  workspace.selectFunction(workspace.containingFunction(id))
  await nextTick()
  const block = [...document.querySelectorAll<HTMLElement>('[data-block-id]')].find(element => element.dataset.blockId === id)
  block?.scrollIntoView?.({behavior:'smooth',block:'center'})
}
</script>

<template>
  <section id="debug-panel" :class="$style.panel" aria-label="Débogueur pas à pas">
    <div :class="$style.header">
      <h3><i class="fa-solid fa-bug" aria-hidden="true" /> Débogage</h3>
      <span :class="[$style.status, debug.enabled && $style.active]">
        {{ !debug.enabled ? 'Inactif' : debug.paused ? 'En pause' : 'En cours' }}
      </span>
    </div>
    <p :class="$style.help">Simulation uniquement — ajoute des points d’arrêt avec le rond à gauche du titre des blocs.</p>
    <div :class="$style.controls">
      <button id="debug-start" type="button" :class="$style.primary" :disabled="debug.enabled" @click="debug.requestStart()">
        <i class="fa-solid fa-play" aria-hidden="true" /> Démarrer
      </button>
      <button id="debug-pause" type="button" :class="$style.secondary" :disabled="!debug.enabled || debug.paused" @click="debug.requestPause()">
        <i class="fa-solid fa-pause" aria-hidden="true" /> Pause
      </button>
      <button id="debug-resume" type="button" :class="$style.secondary" :disabled="!debug.canResume" @click="debug.requestResume()">
        <i class="fa-solid fa-forward" aria-hidden="true" /> Reprendre
      </button>
      <button id="debug-step" type="button" :class="$style.secondary" :disabled="!debug.paused && debug.enabled" @click="debug.requestStep()">
        <i class="fa-solid fa-forward-step" aria-hidden="true" /> Pas
      </button>
      <button id="debug-stop" type="button" :class="$style.secondary" :disabled="!debug.enabled" @click="debug.requestStop()">
        <i class="fa-solid fa-stop" aria-hidden="true" /> Stop
      </button>
    </div>
    <div :class="$style.meta">
      <span>Points d'arrêt : <strong>{{ breakpointCount }}</strong></span>
      <span>Blocs : <strong>{{ workspace.blockCount }}</strong></span>
      <span>Simulateur : <strong>{{ simulator.running ? 'actif' : 'arrêté' }}</strong></span>
    </div>
    <div v-if="debug.currentBlockId" :class="$style.current">
      <span>Dernier bloc exécuté</span>
      <button type="button" @click="navigate(debug.currentBlockId!)">Localiser le bloc <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></button>
    </div>
    <div :class="$style.breakpoints">
      <strong>Points d’arrêt</strong>
      <p v-if="!breakpointCount" :class="$style.help">Aucun point d’arrêt défini.</p>
      <button v-for="id in debug.breakpointIds" :key="id" type="button" @click="navigate(id)">
        <i class="fa-solid fa-circle" aria-hidden="true" /> {{ id }}
      </button>
    </div>
    <div :class="$style.logs" role="log" aria-label="Journal de débogage">
      <p v-if="!debug.events.length" :class="$style.help">Le journal d’exécution apparaîtra ici.</p>
      <div v-for="event in [...debug.events].reverse()" :key="event.id">
        <time>{{ new Date(event.at).toLocaleTimeString('fr-FR') }}</time>
        <button v-if="event.blockId" type="button" @click="navigate(event.blockId)">{{ event.text }}</button>
        <span v-else>{{ event.text }}</span>
      </div>
    </div>
  </section>
</template>

<style module>
.panel { display:flex; flex:1; min-height:0; overflow-y:auto; flex-direction:column; gap:12px; padding:12px; color:var(--color-slate-200); background:var(--color-slate-900); font-size:var(--text-xs); }
.header { display:flex; align-items:center; justify-content:space-between; }
.header h3 { display:flex; align-items:center; gap:8px; font-weight:var(--font-weight-semibold); }
.header i { color:var(--color-brand-500); }
.status,.help { color:var(--color-slate-400); font-size:11px; }
.active { color:var(--color-amber-400); }
.controls { display:flex; flex-wrap:wrap; gap:6px; }
.primary,.secondary { display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:8px 10px; border-radius:var(--radius-md); border:1px solid var(--color-slate-700); }
.primary { background:var(--color-brand-600); color:var(--color-white); border-color:transparent; }
.secondary { background:var(--color-slate-800); }
.primary:hover,.secondary:hover { filter:brightness(1.15); }
button:disabled { opacity:.35; cursor:not-allowed; }
.meta { display:flex; gap:10px; flex-wrap:wrap; color:var(--color-slate-400); }
.meta strong { color:var(--color-slate-100); }
.current,.breakpoints { display:flex; flex-direction:column; align-items:flex-start; gap:6px; padding:10px; border:1px solid var(--color-slate-800); border-radius:var(--radius-lg); background:var(--color-slate-950); }
.current button,.breakpoints button,.logs button { color:var(--color-brand-400); text-align:left; overflow-wrap:anywhere; }
.breakpoints strong { font-size:var(--text-xs); }
.breakpoints i { color:var(--color-red-400); font-size:9px; }
.logs { display:flex; flex-direction:column; gap:6px; min-height:140px; max-height:420px; overflow:auto; padding:10px; border:1px solid var(--color-slate-800); border-radius:var(--radius-lg); background:var(--color-slate-950); font-family:var(--font-mono); }
.logs div { display:flex; gap:7px; }
.logs time { flex-shrink:0; color:var(--color-slate-500); }
</style>
