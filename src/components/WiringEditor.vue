<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useProjectsStore } from '@/stores/projects'
import { useUiStore } from '@/stores/ui'
import { useWorkspaceStore } from '@/stores/workspace'
import { DIGITAL_PINS, ANALOG_PINS, wiringCatalog, wiringDefinition,
  connectorPins, boardPinPoint, type WiringDevice, type WiringType } from '@/services/wiringEditor'
import { analyzePinResources } from '@/services/pinDiagnostics'

const projects = useProjectsStore()
const ui = useUiStore()
const workspace = useWorkspaceStore()
const canvas = ref<SVGSVGElement | null>(null)
const selectedId = ref<string | null>(null)
const error = ref('')
const importErrors = ref<string[]>([])
const draftPosition = ref<{ id: string; x: number; y: number } | null>(null)
let gesture: { id: string; pointerId: number; fromX: number; fromY: number; x: number; y: number } | null = null
const viewport = ref({ x: 0, y: 0 })
const viewBox = computed(() => `${viewport.value.x} ${viewport.value.y} 850 480`)
let pan: { pointerId: number; fromX: number; fromY: number; x: number; y: number; active: boolean; touch: boolean } | null = null
let holdTimer: ReturnType<typeof setTimeout> | null = null
function clearHold() {
  if (holdTimer !== null) clearTimeout(holdTimer)
  holdTimer = null
}
function beginPan(event: PointerEvent) {
  if (!canvas.value || (event.pointerType === 'mouse' && event.button !== 0) || gesture) return
  pan = { pointerId: event.pointerId, fromX: event.clientX, fromY: event.clientY,
    x: viewport.value.x, y: viewport.value.y, active: event.pointerType !== 'touch', touch: event.pointerType === 'touch' }
  if (pan.touch) {
    clearHold()
    holdTimer = setTimeout(() => {
      if (!pan || pan.pointerId !== event.pointerId) return
      pan.active = true
      canvas.value?.setPointerCapture?.(event.pointerId)
    }, 350)
  } else {
    canvas.value.setPointerCapture?.(event.pointerId)
  }
}
function movePan(event: PointerEvent) {
  if (!pan || pan.pointerId !== event.pointerId || !canvas.value) return
  const dx = event.clientX - pan.fromX, dy = event.clientY - pan.fromY
  if (!pan.active) {
    if (Math.hypot(dx, dy) > 8) { clearHold(); pan = null }
    return
  }
  const rect = canvas.value.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  if (event.cancelable) event.preventDefault()
  viewport.value = { x: pan.x - dx * 850 / rect.width, y: pan.y - dy * 480 / rect.height }
}
function endPan(event: PointerEvent) {
  if (!pan || pan.pointerId !== event.pointerId) return
  clearHold()
  pan = null
}
onUnmounted(clearHold)
const devices = computed<WiringDevice[]>(() => projects.wiringDevices.map(node =>
  draftPosition.value?.id === node.id ? { ...node, x: draftPosition.value.x, y: draftPosition.value.y } : node))
const selected = computed(() => projects.wiringDevices.find(d => d.id === selectedId.value) ?? null)
const issues = computed(() => projects.wiringDiagnostics)
const blueprintWarnings = computed(() => analyzePinResources(workspace.blocks).filter(d => d.severity === 'error'))
const digitalContacts = DIGITAL_PINS.map(name => ({name, point: boardPinPoint(name)!}))
const analogContacts = ANALOG_PINS.map(name => ({name, point: boardPinPoint(name)!}))
const wires = computed(() => devices.value.flatMap(node =>
  wiringDefinition(node.type).connectors.flatMap((connector, index) => {
    const pin = node.pins[connector.name]
    const from = pin ? boardPinPoint(pin) : null
    if (!from) return []
    const toX = node.x < 350 ? node.x + 174 : node.x
    const toY = node.y + 24 + index * 13
    const bend = (from.x + toX) / 2
    return [{
      id: node.id + '-' + connector.name, name: connector.name, pin, toX, toY,
      path: 'M' + from.x + ',' + from.y + ' C' + bend + ',' + from.y + ' ' + bend + ',' + toY + ' ' + toX + ',' + toY,
      color: connector.kind === 'ground' ? '#94a3b8' :
        connector.kind === 'power' ? '#f87171' :
        connector.kind === 'analog' ? '#fbbf24' :
        connector.kind === 'sda' || connector.kind === 'scl' ? '#c084fc' : '#38bdf8',
    }]
  })))
function choose(id: string) { selectedId.value = id; error.value = '' }
function addDevice(type: WiringType) {
  importErrors.value = []
  const id = projects.addWiringDevice(type)
  if (!id) {
    error.value = !projects.activeProject || devices.value.length >= 40
      ? 'Maximum de 40 périphériques atteint ou aucun projet actif.'
      : wiringDefinition(type).title + ' : aucune broche compatible libre pour ajouter le composant.'
    return
  }
  choose(id)
}
function syncBlocks() {
  error.value = ''
  const { added, errors } = projects.syncWiringFromBlocks()
  importErrors.value = errors
  if (added || !errors.length) {
    ui.notify(added ? added + ' périphérique(s) ajouté(s) au schéma.' : 'Aucun nouveau périphérique à importer.', 'info')
  }
}
function updatePin(signal: string, pin: string) {
  if (!selected.value) return
  error.value = projects.setWiringPin(selected.value.id, signal, pin) ? '' :
    'Cette broche est incompatible avec le bloc associé. La connexion a été conservée.'
}
function beginDrag(event: PointerEvent, node: WiringDevice) {
  if (event.pointerType === 'mouse' && event.button !== 0 || !canvas.value) return
  event.preventDefault()
  selectedId.value = node.id
  gesture = { id: node.id, pointerId: event.pointerId, fromX: event.clientX, fromY: event.clientY, x: node.x, y: node.y }
  canvas.value.setPointerCapture?.(event.pointerId)
}
function duringDrag(event: PointerEvent) {
  movePan(event)
  if (!gesture || gesture.pointerId !== event.pointerId || !canvas.value) return
  const rect = canvas.value.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  draftPosition.value = {
    id: gesture.id,
    x: Math.max(0, Math.min(680, gesture.x + (event.clientX - gesture.fromX) * 850 / rect.width)),
    y: Math.max(0, Math.min(400, gesture.y + (event.clientY - gesture.fromY) * 480 / rect.height)),
  }
}
function endDrag(event: PointerEvent) {
  endPan(event)
  if (!gesture || gesture.pointerId !== event.pointerId) return
  if (draftPosition.value) projects.moveWiringDevice(gesture.id, draftPosition.value.x, draftPosition.value.y)
  gesture = null
  draftPosition.value = null
}
function deleteSelected() {
  if (!selected.value) return
  projects.removeWiringDevice(selected.value.id)
  selectedId.value = null
}
function exportDiagram() {
  if (!canvas.value) return
  const markup = new XMLSerializer().serializeToString(canvas.value)
  const url = URL.createObjectURL(new Blob([markup], {type:'image/svg+xml;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'arduino-cablage.svg'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div id="wiring-editor" :class="$style.overlay">
    <section aria-labelledby="wiring-title" :class="$style.dialog">
      <header :class="$style.header">
        <div>
          <h3 id="wiring-title"><i class="fa-solid fa-diagram-project" aria-hidden="true" /> Éditeur de câblage</h3>
          <p :class="$style.subtitle">Arduino Uno R3 · {{ projects.activeProject?.name ?? 'Aucun projet' }} · {{ devices.length }} périphérique{{ devices.length > 1 ? 's' : '' }}</p>
        </div>
      </header>
      <div :class="$style.toolbar">
        <button v-for="item in wiringCatalog" :key="item.type" type="button" :data-add-wiring="item.type"
          :title="item.title" :disabled="devices.length >= 40" :class="$style.tool" @click="addDevice(item.type)">
          <i class="fa-solid" :class="item.icon" aria-hidden="true" /><span>{{ item.title }}</span>
        </button>
      </div>
      <div :class="$style.actions">
        <button id="wiring-sync" type="button" :class="$style.secondary" @click="syncBlocks">
          <i class="fa-solid fa-arrows-rotate" aria-hidden="true" /> Récupérer depuis les blocs
        </button>
        <button id="wiring-export" type="button" :class="$style.secondary" @click="exportDiagram">
          <i class="fa-solid fa-file-export" aria-hidden="true" /> Exporter SVG
        </button>
        <span :class="$style.help">Glisse le fond pour naviguer (appui long au toucher), ou glisse un composant pour le déplacer.</span>
      </div>
      <p v-if="importErrors.length" role="alert" :class="$style.warning">{{ importErrors.join(' ') }}</p>
      <div :class="$style.layout">
        <div :class="$style.diagramViewport">
          <svg ref="canvas" id="wiring-canvas" xmlns="http://www.w3.org/2000/svg"  :viewBox="viewBox"
            aria-label="Schéma de câblage Arduino Uno avec fils et composants déplaçables"
            @pointerdown="beginPan" @pointermove="duringDrag" @pointerup="endDrag" @pointercancel="endDrag">
            <defs>
              <pattern id="wiring-grid" width="18" height="18" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r=".85" fill="#334155" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="850" height="480" fill="#0b1220" />
            <rect x="0" y="0" width="850" height="480" fill="url(#wiring-grid)" />
            <g aria-label="Carte Arduino Uno R3">
              <rect x="330" y="64" width="196" height="333" rx="11" fill="#125569" stroke="#38bdf8" stroke-width="2.5" />
              <rect x="348" y="86" width="120" height="35" rx="4" fill="#0d384c" stroke="#26738c" />
              <text x="407" y="102" text-anchor="middle" fill="#e0f2fe" font-size="15" font-weight="700">ARDUINO</text>
              <text x="407" y="115" text-anchor="middle" fill="#67e8f9" font-size="10">UNO R3</text>
              <rect x="356" y="249" width="104" height="68" rx="5" fill="#082f49" stroke="#67e8f9" opacity=".95" />
              <text x="408" y="275" text-anchor="middle" fill="#e0f2fe" font-size="12">ATmega328P</text>
              <text x="408" y="291" text-anchor="middle" fill="#7dd3fc" font-size="10">16 MHz · AVR</text>
              <rect x="366" y="360" width="91" height="18" rx="2" fill="#0e3e55" stroke="#67e8f9" />
              <text x="412" y="373" text-anchor="middle" fill="#e0f2fe" font-size="9">USB / ALIMENTATION</text>
              <g v-for="pin in digitalContacts" :key="pin.name">
                <rect :x="pin.point.x - 6" :y="pin.point.y - 6" width="12" height="12" rx="2" fill="#0f172a" stroke="#94a3b8" />
                <text :x="pin.point.x + 13" :y="pin.point.y + 3" fill="#e2e8f0" font-size="10">{{ pin.name }}</text>
              </g>
              <g v-for="pin in analogContacts" :key="pin.name">
                <rect :x="pin.point.x - 6" :y="pin.point.y - 6" width="12" height="12" rx="2" fill="#0f172a" stroke="#fbbf24" />
                <text :x="pin.point.x - 15" :y="pin.point.y + 3" text-anchor="end" fill="#fde68a" font-size="10">{{ pin.name }}</text>
              </g>
              <g>
                <circle cx="385" cy="78" r="6" fill="#ef4444" stroke="#fecaca" />
                <text x="385" y="61" text-anchor="middle" fill="#fecaca" font-size="10">5V</text>
                <circle cx="454" cy="78" r="6" fill="#64748b" stroke="#e2e8f0" />
                <text x="454" y="61" text-anchor="middle" fill="#cbd5e1" font-size="10">GND</text>
              </g>
            </g>
            <g aria-label="Fils du schéma">
              <path v-for="wire in wires" :key="wire.id" :data-wiring-wire="wire.id" :d="wire.path"
                :stroke="wire.color" fill="none" stroke-width="2.4" stroke-linecap="round" opacity=".92">
                <title>{{ wire.name }} → {{ wire.pin }}</title>
              </path>
            </g>
            <g v-for="node in devices" :key="node.id" :data-wiring-node="node.id"
              :transform="'translate(' + node.x + ',' + node.y + ')'"
              :class="$style.draggable" @pointerdown.stop="beginDrag($event, node)" @click="choose(node.id)">
              <rect width="174" height="82" rx="6" fill="#111e32" :stroke="selectedId === node.id ? '#38bdf8' : '#475569'"
                :stroke-width="selectedId === node.id ? 2.5 : 1.5" />
              <rect width="5" height="82" rx="2" :fill="selectedId === node.id ? '#38bdf8' : '#64748b'" />
              <text x="13" y="18" fill="#f1f5f9" font-size="11" font-weight="600">{{ node.label.slice(0, 25) }}</text>
              <text x="13" y="38" fill="#94a3b8" font-size="9">{{ wiringDefinition(node.type).title.slice(0, 29) }}</text>
              <g v-for="(connector, index) in wiringDefinition(node.type).connectors" :key="connector.name">
                <circle :cx="node.x < 350 ? 174 : 0" :cy="24 + index * 13" r="4"
                  :fill="connector.kind === 'ground' ? '#94a3b8' : connector.kind === 'power' ? '#f87171' : '#38bdf8'" />
                <text x="13" :y="57 + index * 7" fill="#cbd5e1" font-size="8" v-if="index < 3">{{ connector.name }} : {{ node.pins[connector.name] }}</text>
              </g>
            </g>
            <text v-if="!devices.length" x="420" y="447" text-anchor="middle" fill="#94a3b8" font-size="14">
              Ajoute un périphérique ou récupère les composants depuis les blocs.
            </text>
          </svg>
        </div>
        <aside :class="$style.inspector" aria-label="Configuration du câblage">
          <div :class="$style.inspectorHeading">
            <h4><i class="fa-solid fa-sliders" aria-hidden="true" /> Inspecteur</h4>
            <span :class="$style.help">{{ selected ? 'Composant sélectionné' : 'Aucune sélection' }}</span>
          </div>
          <template v-if="selected">
            <label for="wiring-device-name">Nom du composant</label>
            <input id="wiring-device-name" :value="selected.label" maxlength="70"
              @change="projects.renameWiringDevice(selected.id, ($event.target as HTMLInputElement).value)" />
            <span v-if="selected.linkedBlockId" :class="$style.linked">
              <i class="fa-solid fa-link" aria-hidden="true" /> Associé à un bloc du programme
            </span>
            <div v-for="connector in wiringDefinition(selected.type).connectors" :key="connector.name" :class="$style.connector">
              <label :for="'wire-pin-' + connector.name">{{ connector.name }}</label>
              <select :id="'wire-pin-' + connector.name" :value="selected.pins[connector.name]"
                :disabled="connector.kind === 'power' || connector.kind === 'ground' || connector.kind === 'sda' || connector.kind === 'scl'"
                @change="updatePin(connector.name, ($event.target as HTMLSelectElement).value)">
                <option v-for="pin in connectorPins(connector.kind)" :key="pin" :value="pin">{{ pin }}</option>
              </select>
            </div>
            <div :class="$style.coordinates">
              <label for="wire-x">X</label>
              <input id="wire-x" type="number" min="0" max="680" :value="Math.round(selected.x)"
                @change="projects.moveWiringDevice(selected.id, Number(($event.target as HTMLInputElement).value), selected.y)" />
              <label for="wire-y">Y</label>
              <input id="wire-y" type="number" min="0" max="400" :value="Math.round(selected.y)"
                @change="projects.moveWiringDevice(selected.id, selected.x, Number(($event.target as HTMLInputElement).value))" />
            </div>
            <button type="button" id="wiring-delete" :class="$style.danger" @click="deleteSelected">
              <i class="fa-solid fa-trash-can" aria-hidden="true" /> Retirer le composant
            </button>
          </template>
          <p v-else :class="$style.help">Clique sur un composant du schéma pour modifier ses connexions, ou ajoute-en un avec la barre supérieure.</p>
          <p v-if="error" role="alert" :class="$style.warning">{{ error }}</p>
          <div :class="$style.diagnosticTitle"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> Vérification</div>
          <p v-if="!issues.length && !blueprintWarnings.length" :class="$style.ok">
            <i class="fa-solid fa-circle-check" aria-hidden="true" /> Aucune incompatibilité entre les blocs et le câblage détectée.
          </p>
          <p v-for="issue in issues" :key="issue.id" :class="$style.warning">{{ issue.title }} : {{ issue.message }}</p>
          <p v-for="issue in blueprintWarnings.slice(0, 4)" :key="issue.id" :class="$style.warning">Programme : {{ issue.title }}</p>
        </aside>
      </div>
      <footer :class="$style.footer">
        <p>Schéma logique uniquement : vérifie toujours les résistances, tensions et courants avant tout montage physique.</p>
      </footer>
    </section>
  </div>
</template>

<style module>
.overlay { display:flex; flex:1; min-width:0; min-height:0; overflow:hidden; background:var(--color-slate-950); }
.dialog { display:flex; flex:1; min-width:0; min-height:0; flex-direction:column; width:100%; overflow:hidden; padding:18px; background:var(--color-slate-900); color:var(--color-slate-200); gap:12px; }
.header,.toolbar,.actions,.footer { display:flex; align-items:center; gap:8px; }
.header,.footer { justify-content:space-between; }
.header h3 { display:flex; align-items:center; gap:9px; font-size:var(--text-sm); font-weight:var(--font-weight-semibold); }
.header h3 i { color:var(--color-brand-500); }
.subtitle,.help { color:var(--color-slate-400); font-size:11px; }
.subtitle { margin-top:5px; }
.close { padding:7px; color:var(--color-slate-400); }
.toolbar { overflow-x:auto; padding:5px 0; }
.tool { display:flex; gap:7px; align-items:center; flex-shrink:0; padding:8px 10px; border-radius:var(--radius-md); border:1px solid var(--color-slate-700); background:var(--color-slate-950); color:var(--color-slate-200); white-space:nowrap; font-size:11px; }
.tool i { color:var(--color-brand-400); }
.tool:hover { border-color:var(--color-brand-500); }
.tool:disabled { opacity:.4; }
.actions { flex-wrap:wrap; }
.secondary { display:inline-flex; gap:7px; align-items:center; padding:8px 10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); background:var(--color-slate-800); color:var(--color-slate-100); font-size:11px; }
.secondary:hover { background:var(--color-slate-700); }
.layout { display:grid; grid-template-columns:minmax(0,1fr) 238px; gap:12px; overflow:hidden; min-height:0; flex:1; }
.diagramViewport { min-height:280px; overflow:hidden; border:1px solid var(--color-slate-800); border-radius:var(--radius-md); background:#0b1220; }
.diagramViewport svg { display:block; width:100%; height:100%; min-height:290px; touch-action:none; user-select:none; }
.draggable { cursor:grab; }
.draggable:active { cursor:grabbing; }
.inspector { display:flex; flex-direction:column; align-items:stretch; gap:8px; min-height:0; overflow:auto; padding:12px; border:1px solid var(--color-slate-800); border-radius:var(--radius-md); background:var(--color-slate-950); font-size:var(--text-xs); }
.inspectorHeading { display:flex; flex-direction:column; gap:5px; padding-bottom:9px; border-bottom:1px solid var(--color-slate-800); }
.inspectorHeading h4 { display:flex; gap:7px; align-items:center; font-weight:var(--font-weight-semibold); }
.inspectorHeading h4 i { color:var(--color-brand-400); }
.inspector label { color:var(--color-slate-300); font-size:11px; }
.inspector input,.inspector select { min-width:0; width:100%; padding:7px; background:var(--color-slate-900); border:1px solid var(--color-slate-700); border-radius:var(--radius-md); color:var(--color-slate-100); font-size:11px; }
.connector { display:flex; justify-content:space-between; align-items:center; gap:8px; }
.connector select { width:110px; }
.coordinates { display:grid; grid-template-columns:auto 1fr auto 1fr; align-items:center; gap:5px; }
.linked { color:var(--color-emerald-400); font-size:11px; }
.danger { display:flex; gap:7px; align-items:center; justify-content:center; padding:8px; margin-top:7px; border-radius:var(--radius-md); background:var(--color-slate-800); border:1px solid var(--color-red-400); color:var(--color-red-400); }
.diagnosticTitle { display:flex; align-items:center; gap:7px; padding-top:10px; margin-top:5px; border-top:1px solid var(--color-slate-800); font-weight:var(--font-weight-semibold); }
.warning { color:var(--color-amber-400); font-size:11px; overflow-wrap:anywhere; }
.ok { color:var(--color-emerald-400); font-size:11px; }
.footer { border-top:1px solid var(--color-slate-800); padding-top:10px; font-size:11px; color:var(--color-slate-400); }
.primary { padding:8px 14px; border-radius:var(--radius-md); background:var(--color-brand-600); color:var(--color-white); flex-shrink:0; }
@media(max-width:760px) { .dialog { padding:11px; } .layout { display:flex; flex-direction:column; overflow-y:auto; } .diagramViewport { flex-shrink:0; } .inspector { flex-shrink:0; max-height:300px; } .footer { flex-wrap:wrap; } }
</style>
