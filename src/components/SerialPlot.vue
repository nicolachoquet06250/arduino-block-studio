<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSerialMonitorStore } from '@/stores/serialMonitor'
import { samplesFromEntries, plotFrame, serialSamplesCsv } from '@/services/serialPlot'

const monitor = useSerialMonitorStore()
const samples = computed(() => samplesFromEntries(monitor.entries))
const metrics = computed(() => [...new Set(samples.value.map(sample => sample.metric))])
const excluded = ref<string[]>([])
const displayed = computed(() => metrics.value.filter(name => !excluded.value.includes(name)))
const windowSize = ref(120)
const frame = computed(() => plotFrame(samples.value, displayed.value, windowSize.value))
const swatches = ['var(--color-brand-400)', 'var(--color-blue-400)', 'var(--color-amber-400)',
  'var(--color-emerald-400)', 'var(--color-pink-400)', 'var(--color-orange-400)']
function color(name: string) { return swatches[metrics.value.indexOf(name) % swatches.length] }
function toggle(name: string) {
  excluded.value = excluded.value.includes(name) ?
    excluded.value.filter(item => item !== name) : [...excluded.value, name]
}
function exportCsv() {
  const content = serialSamplesCsv(samples.value)
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'arduino-mesures-serie.csv'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <section id="serial-plot" :class="$style.panel" aria-label="Graphique série temps réel">
    <div :class="$style.heading">
      <h3><i class="fa-solid fa-chart-line" aria-hidden="true" /> Graphique série</h3>
      <span :class="$style.status">{{ monitor.connected ? 'USB connecté' : 'Hors ligne' }}</span>
    </div>
    <p :class="$style.help">Données du moniteur USB : <code>temp:24.6;hum:59</code> ou valeurs numériques séparées par des virgules.</p>
    <div :class="$style.actions">
      <label for="plot-window">Fenêtre</label>
      <select id="plot-window" v-model.number="windowSize">
        <option :value="40">40 mesures</option>
        <option :value="120">120 mesures</option>
        <option :value="300">300 mesures</option>
        <option :value="500">500 mesures</option>
      </select>
      <button id="plot-export" type="button" :disabled="!samples.length" :class="$style.secondary" @click="exportCsv">
        <i class="fa-solid fa-download" aria-hidden="true" /> Export CSV
      </button>
    </div>
    <div v-if="metrics.length" :class="$style.metrics" aria-label="Choix des séries">
      <label v-for="name in metrics" :key="name" :class="$style.metric">
        <input type="checkbox" :checked="!excluded.includes(name)" :aria-label="'Afficher ' + name" @change="toggle(name)" />
        <span :class="$style.swatch" :style="{ background: color(name) }" aria-hidden="true" />
        {{ name }}
      </label>
    </div>
    <div :class="$style.chartBox">
      <svg v-if="frame.lines.length" :class="$style.chart" viewBox="0 0 360 200" role="img"
        aria-label="Courbes des mesures série avec échelle automatique">
        <g stroke="var(--color-slate-700)" stroke-width=".7" opacity=".7">
          <line v-for="row in [32, 68, 104, 140, 176]" :key="row" x1="32" x2="342" :y1="row" :y2="row" />
          <line x1="32" x2="32" y1="32" y2="176" />
        </g>
        <text x="3" y="34" :class="$style.axisLabel">{{ Number(frame.upper.toFixed(2)) }}</text>
        <text x="3" y="177" :class="$style.axisLabel">{{ Number(frame.lower.toFixed(2)) }}</text>
        <polyline v-for="line in frame.lines" :key="line.key" :points="line.points" :stroke="color(line.key)"
          fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        <text x="32" y="194" :class="$style.axisLabel">{{ new Date(frame.first).toLocaleTimeString('fr-FR') }}</text>
        <text x="342" y="194" text-anchor="end" :class="$style.axisLabel">{{ new Date(frame.last).toLocaleTimeString('fr-FR') }}</text>
      </svg>
      <p v-else :class="$style.empty">Aucune mesure numérique à afficher. Connecte le moniteur série et envoie des données sous forme « température:24.5 ».</p>
    </div>
    <div v-if="frame.lines.length" :class="$style.summary">
      <div v-for="line in frame.lines" :key="line.key" :class="$style.result">
        <span><i :class="$style.swatch" :style="{ background:color(line.key) }" aria-hidden="true" /> {{ line.key }}</span>
        <strong>{{ Number(line.current.toFixed(3)) }}</strong>
        <small>{{ line.count }} points · min {{ Number(line.min.toFixed(3)) }} · max {{ Number(line.max.toFixed(3)) }}</small>
      </div>
    </div>
    <p :class="$style.help">Les données sont uniquement celles reçues durant cette session du navigateur. Elles ne proviennent pas du simulateur.</p>
  </section>
</template>

<style module>
.panel { display:flex; flex:1; flex-direction:column; gap:12px; overflow-y:auto; padding:12px; color:var(--color-slate-200); background:var(--color-slate-900); font-size:var(--text-xs); }
.heading { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.heading h3 { display:flex; align-items:center; gap:8px; font-weight:var(--font-weight-semibold); }
.heading i { color:var(--color-brand-500); }
.status,.help { color:var(--color-slate-400); font-size:11px; }
.help code { color:var(--color-emerald-400); }
.actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.actions label { color:var(--color-slate-400); }
.actions select { border:1px solid var(--color-slate-700); background:var(--color-slate-950); border-radius:var(--radius-md); padding:7px; }
.secondary { display:inline-flex; align-items:center; gap:6px; padding:7px 10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); background:var(--color-slate-800); }
.secondary:hover { background:var(--color-slate-700); }
.secondary:disabled { opacity:.4; cursor:not-allowed; }
.metrics { display:flex; flex-wrap:wrap; gap:7px; }
.metric { display:inline-flex; align-items:center; gap:5px; border:1px solid var(--color-slate-700); background:var(--color-slate-950); border-radius:var(--radius-md); padding:5px 7px; cursor:pointer; }
.metric input { accent-color:var(--color-brand-500); }
.swatch { display:inline-block; width:9px; height:9px; border-radius:2px; flex-shrink:0; }
.chartBox { border:1px solid var(--color-slate-800); border-radius:var(--radius-lg); background:var(--color-slate-950); padding:10px; min-height:215px; }
.chart { width:100%; height:auto; max-height:330px; overflow:visible; }
.axisLabel { fill:var(--color-slate-400); font-size:9px; font-family:var(--font-mono); }
.empty { min-height:190px; display:flex; align-items:center; justify-content:center; text-align:center; padding:14px; color:var(--color-slate-400); }
.summary { display:flex; flex-direction:column; gap:6px; }
.result { display:grid; grid-template-columns:1fr auto; gap:4px; padding:9px; border:1px solid var(--color-slate-800); background:var(--color-slate-950); border-radius:var(--radius-md); }
.result span { display:flex; align-items:center; gap:7px; }
.result strong { color:var(--color-slate-100); }
.result small { grid-column:1/-1; color:var(--color-slate-400); }
</style>
