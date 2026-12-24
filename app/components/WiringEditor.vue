<script setup lang="ts">
import { useEditorAccessStore } from '~/stores/editorAccess'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useProjectsStore } from '~/stores/projects'
import { useUiStore } from '~/stores/ui'
import { useWorkspaceStore } from '~/stores/workspace'
import { DIGITAL_PINS, ANALOG_PINS, wiringCatalog, wiringDefinition,
  connectorPins, boardPinPoint, type WiringDevice, type WiringType } from '~/services/wiringEditor'
import { analyzePinResources } from '~/services/pinDiagnostics'
// Visuel partagé avec l'exemple SVG de l'Aide (SPEC-87) : mêmes
// constantes, donc même rendu trait pour trait.
import { WIRING_BOARD, WIRING_CANVAS, WIRING_DEVICE_BOX, WIRING_WIRE,
  wiringConnectorColor, wiringWireColor } from '#shared/data/wiringVisual'

defineEmits<{ simulator: [] }>()
type Panel = 'components' | 'inspector' | 'alerts'
const access = useEditorAccessStore()
const panel = ref<Panel | null>(null)
function togglePanel(name: Panel) {
  panel.value = panel.value === name ? null : name
}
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
const zoom = ref(1)
const viewBox = computed(() => {
  const { width, height } = WIRING_CANVAS
  return [viewport.value.x + (width - width / zoom.value) / 2,
    viewport.value.y + (height - height / zoom.value) / 2, width / zoom.value, height / zoom.value].join(' ')
})
// Le SVG conserve ses proportions, y compris en portrait.
function canvasScale(rect: DOMRect) {
  return Math.min(rect.width / WIRING_CANVAS.width, rect.height / WIRING_CANVAS.height) * zoom.value
}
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
  viewport.value = { x: pan.x - dx / canvasScale(rect), y: pan.y - dy / canvasScale(rect) }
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
const blueprintWarnings = computed(() => analyzePinResources(workspace.activeBlocks).filter(d => d.severity === 'error'))
const alertCount = computed(() => issues.value.length + blueprintWarnings.value.length + importErrors.value.length + Number(!!error.value))
const digitalContacts = DIGITAL_PINS.map(name => ({name, point: boardPinPoint(name)!}))
const analogContacts = ANALOG_PINS.map(name => ({name, point: boardPinPoint(name)!}))
const lightWireColors = {
  ground: '#475569', power: '#dc2626', analog: '#b45309',
  sda: '#7e22ce', scl: '#7e22ce', digital: '#0369a1',
}
const wires = computed(() => devices.value.flatMap(node =>
  wiringDefinition(node.type).connectors.flatMap((connector, index) => {
    const pin = node.pins[connector.name]
    const from = pin ? boardPinPoint(pin) : null
    if (!from) return []
    const toX = node.x < 350 ? node.x + WIRING_DEVICE_BOX.width : node.x
    const toY = node.y + WIRING_DEVICE_BOX.connector.firstY + index * WIRING_DEVICE_BOX.connector.stepY
    const bend = (from.x + toX) / 2
    return [{
      id: node.id + '-' + connector.name, name: connector.name, pin, toX, toY,
      path: 'M' + from.x + ',' + from.y + ' C' + bend + ',' + from.y + ' ' + bend + ',' + toY + ' ' + toX + ',' + toY,
      color: diagramColor(lightWireColors[connector.kind], wiringWireColor(connector.kind)),
    }]
  })))
// Les attributs SVG suivent le color-scheme de l’éditeur, y compris en mode système.
function diagramColor(light: string, dark: string) {
  return `light-dark(${light}, ${dark})`
}

function choose(id: string) { selectedId.value = id; error.value = '' }
function addDevice(type: WiringType) {
  panel.value = null
  importErrors.value = []
  const id = projects.addWiringDevice(type)
  if (!id) {
    panel.value = 'alerts'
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
  if (errors.length) panel.value = 'alerts'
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
    x: Math.max(0, Math.min(680, gesture.x + (event.clientX - gesture.fromX) / canvasScale(rect))),
    y: Math.max(0, Math.min(400, gesture.y + (event.clientY - gesture.fromY) / canvasScale(rect))),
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
// En portrait, cadrer le montage réel autour de la carte et des périphériques.
// Ne pas déplacer la vue pendant le glissement d’un composant.
function fitCircuit() {
  viewport.value = { x: 0, y: 0 }
  zoom.value = 1
  const rect = canvas.value?.getBoundingClientRect()
  if (!rect || rect.width >= rect.height) return
  const left = Math.min(WIRING_BOARD.x, ...devices.value.map(d => d.x))
  const right = Math.max(WIRING_BOARD.x + WIRING_BOARD.width, ...devices.value.map(d => d.x + WIRING_DEVICE_BOX.width))
  zoom.value = Math.max(1, Math.min(1.8, WIRING_CANVAS.width / (right - left + 60),
    rect.height / rect.width * WIRING_CANVAS.width / (WIRING_CANVAS.height + 110)))
  viewport.value.x = (left + right - WIRING_CANVAS.width) / 2
}
onMounted(fitCircuit)
watch([() => projects.activeProject?.id, () => devices.value.length], fitCircuit, { flush: 'post' })

function exportDiagram() {
  if (access.demo) return
  if (!canvas.value) return
  const diagram = canvas.value.cloneNode(true) as SVGSVGElement
  diagram.setAttribute('viewBox', `0 0 ${WIRING_CANVAS.width} ${WIRING_CANVAS.height}`)
  // Un lecteur SVG externe ne connaît ni le thème du compte ni les styles de la page.
  const themed = '[fill^="light-dark"], [stroke^="light-dark"]'
  const originals = canvas.value.querySelectorAll(themed)
  diagram.querySelectorAll(themed).forEach((element, index) => {
    const style = getComputedStyle(originals[index]!)
    for (const attr of ['fill', 'stroke'] as const) {
      if (element.getAttribute(attr)?.startsWith('light-dark')) element.setAttribute(attr, style[attr])
    }
  })
  const markup = new XMLSerializer().serializeToString(diagram)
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
  <div id="wiring-editor" @keydown.esc="panel = null" :class="$style.overlay">
    <section aria-labelledby="wiring-title" :class="$style.dialog">
      <header :class="$style.header">
        <div>
          <h3 id="wiring-title"><i class="fa-solid fa-diagram-project" aria-hidden="true" /> Éditeur de câblage</h3>
          <p :class="$style.subtitle">Arduino Uno R3 · {{ projects.activeProject?.name ?? 'Aucun projet' }} · {{ devices.length }} périphérique{{ devices.length > 1 ? 's' : '' }}</p>
        </div>
      </header>
      <div :class="$style.actions">
        <button id="wiring-sync" type="button" :class="$style.secondary" @click="syncBlocks">
          <i class="fa-solid fa-arrows-rotate" aria-hidden="true" /> Récupérer depuis les blocs
        </button>
        <button id="wiring-export" :disabled="access.demo" :title="access.demo ? 'Créez un compte pour exporter le câblage' : undefined" type="button" :class="$style.secondary" @click="exportDiagram">
          <i class="fa-solid fa-file-export" aria-hidden="true" /> Exporter SVG
        </button>
        <span :class="$style.help">Glisse le fond pour naviguer (appui long au toucher), ou glisse un composant pour le déplacer.</span>
      </div>
      <nav :class="$style.controls" aria-label="Panneaux du câblage">
        <button id="toggle-components" type="button" aria-controls="wiring-components" aria-label="Composants"
          :aria-expanded="panel === 'components'" @click="togglePanel('components')">
          <i class="fa-solid fa-microchip" aria-hidden="true" /><span>Composants</span>
        </button>
        <button id="toggle-alerts" type="button" aria-controls="wiring-alerts"
          :aria-expanded="panel === 'alerts'" @click="togglePanel('alerts')">
          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> Alertes <span aria-live="polite">{{ alertCount }}</span>
        </button>
        <button id="toggle-inspector" type="button" aria-controls="wiring-inspector"
          :aria-expanded="panel === 'inspector'" @click="togglePanel('inspector')">
          <i class="fa-solid fa-sliders" aria-hidden="true" /> Inspecteur
        </button>
        <button type="button" aria-label="Afficher le simulateur et le code" aria-controls="mobile-inspector" @click="panel = null; $emit('simulator')">
          <i class="fa-solid fa-play" aria-hidden="true" />
        </button>
      </nav>
      <button v-if="panel" :class="$style.backdrop" type="button" aria-label="Fermer le panneau" @click="panel = null" />
      <div :class="$style.layout">
        <aside id="wiring-components" aria-label="Composants disponibles" :class="[$style.toolbar, panel === 'components' && $style.open]">
          <h4>Composants</h4>
          <button v-for="item in wiringCatalog" :key="item.type" type="button" :data-add-wiring="item.type"
            :title="item.title" :disabled="devices.length >= 40" :class="$style.tool" @click="addDevice(item.type)">
            <i class="fa-solid" :class="item.icon" aria-hidden="true" /><span>{{ item.title }}</span>
          </button>
        </aside>
        <div :class="$style.zoom">
          <button type="button" aria-label="Agrandir le circuit" @click="zoom *= 1.25">+</button>
          <button type="button" aria-label="Réduire le circuit" @click="zoom = Math.max(0.5, zoom / 1.25)">−</button>
          <button type="button" aria-label="Recentrer le circuit" @click="fitCircuit"><i class="fa-solid fa-crosshairs" aria-hidden="true" /></button>
        </div>
        <div :class="$style.diagramViewport">
          <svg ref="canvas" id="wiring-canvas" xmlns="http://www.w3.org/2000/svg"  :viewBox="viewBox"
            aria-label="Schéma de câblage Arduino Uno avec fils et composants déplaçables"
            @pointerdown="beginPan" @pointermove="duringDrag" @pointerup="endDrag" @pointercancel="endDrag">
            <defs>
              <pattern id="wiring-grid" :width="WIRING_CANVAS.gridSize" :height="WIRING_CANVAS.gridSize" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r=".85" :fill="diagramColor('#94a3b8', WIRING_CANVAS.gridDot)" />
              </pattern>
            </defs>
            <rect x="0" y="0" :width="WIRING_CANVAS.width" :height="WIRING_CANVAS.height" :fill="diagramColor('#f6f8fb', WIRING_CANVAS.background)" />
            <rect x="0" y="0" :width="WIRING_CANVAS.width" :height="WIRING_CANVAS.height" fill="url(#wiring-grid)" />
            <g aria-label="Carte Arduino Uno R3">
              <rect :x="WIRING_BOARD.x" :y="WIRING_BOARD.y" :width="WIRING_BOARD.width" :height="WIRING_BOARD.height" :rx="WIRING_BOARD.rx" :fill="WIRING_BOARD.fill" :stroke="WIRING_BOARD.stroke" :stroke-width="WIRING_BOARD.strokeWidth" />
              <rect :x="WIRING_BOARD.header.x" :y="WIRING_BOARD.header.y" :width="WIRING_BOARD.header.width" :height="WIRING_BOARD.header.height" :rx="WIRING_BOARD.header.rx" :fill="WIRING_BOARD.header.fill" :stroke="WIRING_BOARD.header.stroke" />
              <text :x="WIRING_BOARD.title.x" :y="WIRING_BOARD.title.y" text-anchor="middle" :fill="WIRING_BOARD.title.fill" :font-size="WIRING_BOARD.title.fontSize" :font-weight="WIRING_BOARD.title.fontWeight">{{ WIRING_BOARD.title.text }}</text>
              <text :x="WIRING_BOARD.subtitle.x" :y="WIRING_BOARD.subtitle.y" text-anchor="middle" :fill="WIRING_BOARD.subtitle.fill" :font-size="WIRING_BOARD.subtitle.fontSize">{{ WIRING_BOARD.subtitle.text }}</text>
              <rect :x="WIRING_BOARD.chip.x" :y="WIRING_BOARD.chip.y" :width="WIRING_BOARD.chip.width" :height="WIRING_BOARD.chip.height" :rx="WIRING_BOARD.chip.rx" :fill="WIRING_BOARD.chip.fill" :stroke="WIRING_BOARD.chip.stroke" :opacity="WIRING_BOARD.chip.opacity" />
              <text :x="WIRING_BOARD.chipTitle.x" :y="WIRING_BOARD.chipTitle.y" text-anchor="middle" :fill="WIRING_BOARD.chipTitle.fill" :font-size="WIRING_BOARD.chipTitle.fontSize">{{ WIRING_BOARD.chipTitle.text }}</text>
              <text :x="WIRING_BOARD.chipSubtitle.x" :y="WIRING_BOARD.chipSubtitle.y" text-anchor="middle" :fill="WIRING_BOARD.chipSubtitle.fill" :font-size="WIRING_BOARD.chipSubtitle.fontSize">{{ WIRING_BOARD.chipSubtitle.text }}</text>
              <rect :x="WIRING_BOARD.usb.x" :y="WIRING_BOARD.usb.y" :width="WIRING_BOARD.usb.width" :height="WIRING_BOARD.usb.height" :rx="WIRING_BOARD.usb.rx" :fill="WIRING_BOARD.usb.fill" :stroke="WIRING_BOARD.usb.stroke" />
              <text :x="WIRING_BOARD.usbText.x" :y="WIRING_BOARD.usbText.y" text-anchor="middle" :fill="WIRING_BOARD.usbText.fill" :font-size="WIRING_BOARD.usbText.fontSize">{{ WIRING_BOARD.usbText.text }}</text>
              <g v-for="pin in digitalContacts" :key="pin.name">
                <rect :x="pin.point.x - 6" :y="pin.point.y - 6" width="12" height="12" rx="2" :fill="WIRING_BOARD.digitalPin.fill" :stroke="WIRING_BOARD.digitalPin.stroke" />
                <text :x="pin.point.x + 13" :y="pin.point.y + 3" :fill="WIRING_BOARD.digitalPin.labelFill" font-size="10">{{ pin.name }}</text>
              </g>
              <g v-for="pin in analogContacts" :key="pin.name">
                <rect :x="pin.point.x - 6" :y="pin.point.y - 6" width="12" height="12" rx="2" :fill="WIRING_BOARD.analogPin.fill" :stroke="WIRING_BOARD.analogPin.stroke" />
                <text :x="pin.point.x - 15" :y="pin.point.y + 3" text-anchor="end" :fill="WIRING_BOARD.analogPin.labelFill" font-size="10">{{ pin.name }}</text>
              </g>
              <g>
                <circle :cx="WIRING_BOARD.powerPin.cx" :cy="WIRING_BOARD.powerPin.cy" :r="WIRING_BOARD.powerPin.r" :fill="WIRING_BOARD.powerPin.fill" :stroke="WIRING_BOARD.powerPin.stroke" />
                <text :x="WIRING_BOARD.powerPin.cx" :y="WIRING_BOARD.powerPin.labelY" text-anchor="middle" :fill="diagramColor('#be123c', WIRING_BOARD.powerPin.labelFill)" font-size="10">5V</text>
                <circle :cx="WIRING_BOARD.groundPin.cx" :cy="WIRING_BOARD.groundPin.cy" :r="WIRING_BOARD.groundPin.r" :fill="WIRING_BOARD.groundPin.fill" :stroke="WIRING_BOARD.groundPin.stroke" />
                <text :x="WIRING_BOARD.groundPin.cx" :y="WIRING_BOARD.groundPin.labelY" text-anchor="middle" :fill="diagramColor('#334155', WIRING_BOARD.groundPin.labelFill)" font-size="10">GND</text>
              </g>
            </g>
            <g aria-label="Fils du schéma">
              <path v-for="wire in wires" :key="wire.id" :data-wiring-wire="wire.id" :d="wire.path"
                :stroke="wire.color" fill="none" :stroke-width="WIRING_WIRE.strokeWidth" stroke-linecap="round" :opacity="WIRING_WIRE.opacity">
                <title>{{ wire.name }} → {{ wire.pin }}</title>
              </path>
            </g>
            <g v-for="node in devices" :key="node.id" :data-wiring-node="node.id"
              :transform="'translate(' + node.x + ',' + node.y + ')'"
              :class="$style.draggable" @pointerdown.stop="beginDrag($event, node)" @click="choose(node.id)">
              <rect :width="WIRING_DEVICE_BOX.width" :height="WIRING_DEVICE_BOX.height" :rx="WIRING_DEVICE_BOX.rx" :fill="diagramColor('#ffffff', WIRING_DEVICE_BOX.fill)" :stroke="selectedId === node.id ? WIRING_DEVICE_BOX.selectedStroke : WIRING_DEVICE_BOX.stroke"
                :stroke-width="selectedId === node.id ? WIRING_DEVICE_BOX.selectedStrokeWidth : WIRING_DEVICE_BOX.strokeWidth" />
              <rect :width="WIRING_DEVICE_BOX.accentWidth" :height="WIRING_DEVICE_BOX.height" rx="2" :fill="selectedId === node.id ? WIRING_DEVICE_BOX.selectedAccent : WIRING_DEVICE_BOX.accent" />
              <text :x="WIRING_DEVICE_BOX.label.x" :y="WIRING_DEVICE_BOX.label.y" :fill="diagramColor('#0f172a', WIRING_DEVICE_BOX.label.fill)" :font-size="WIRING_DEVICE_BOX.label.fontSize" :font-weight="WIRING_DEVICE_BOX.label.fontWeight">{{ node.label.slice(0, WIRING_DEVICE_BOX.label.maxLength) }}</text>
              <text :x="WIRING_DEVICE_BOX.title.x" :y="WIRING_DEVICE_BOX.title.y" :fill="diagramColor('#475569', WIRING_DEVICE_BOX.title.fill)" :font-size="WIRING_DEVICE_BOX.title.fontSize">{{ wiringDefinition(node.type).title.slice(0, WIRING_DEVICE_BOX.title.maxLength) }}</text>
              <g v-for="(connector, index) in wiringDefinition(node.type).connectors" :key="connector.name">
                <circle :cx="node.x < 350 ? WIRING_DEVICE_BOX.width : 0" :cy="WIRING_DEVICE_BOX.connector.firstY + index * WIRING_DEVICE_BOX.connector.stepY" :r="WIRING_DEVICE_BOX.connector.r"
                  :fill="wiringConnectorColor(connector.kind)" />
                <text :x="WIRING_DEVICE_BOX.connectorText.x" :y="WIRING_DEVICE_BOX.connectorText.firstY + index * WIRING_DEVICE_BOX.connectorText.stepY" :fill="diagramColor('#334155', WIRING_DEVICE_BOX.connectorText.fill)" :font-size="WIRING_DEVICE_BOX.connectorText.fontSize" v-if="index < WIRING_DEVICE_BOX.connectorText.maxLines">{{ connector.name }} : {{ node.pins[connector.name] }}</text>
              </g>
            </g>
            <text v-if="!devices.length" x="420" y="447" text-anchor="middle" :fill="diagramColor('#475569', '#94a3b8')" font-size="14">
              Ajoute un périphérique ou récupère les composants depuis les blocs.
            </text>
          </svg>
        </div>
        <aside id="wiring-inspector" :class="[$style.inspector, panel === 'inspector' && $style.open]" aria-label="Configuration du câblage">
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
          <p v-else :class="$style.help">Clique sur un composant du schéma pour modifier ses connexions, ou ajoute-en un depuis le panneau Composants.</p>
        </aside>
        <aside id="wiring-alerts" aria-label="Alertes du câblage" :class="[$style.alerts, panel === 'alerts' && $style.open]">
          <slot />
          <p v-if="importErrors.length" role="alert" :class="$style.warning">{{ importErrors.join(' ') }}</p>
          <p v-if="error" role="alert" :class="$style.warning">{{ error }}</p>
          <div :class="$style.diagnosticTitle"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> Vérification</div>
          <p v-if="!alertCount" :class="$style.ok">
            <i class="fa-solid fa-circle-check" aria-hidden="true" /> Aucune incompatibilité entre les blocs et le câblage détectée.
          </p>
          <p v-for="issue in issues" :key="issue.id" :class="$style.warning">{{ issue.title }} : {{ issue.message }}</p>
          <p v-for="issue in blueprintWarnings" :key="issue.id" :class="$style.warning">Programme : {{ issue.title }}</p>
          <p :class="$style.help">Vérifie les résistances, tensions et courants avant tout montage physique.</p>
        </aside>
      </div>
    </section>
  </div>
</template>

<style module>
.overlay { display:flex; flex:1; min-width:0; min-height:0; overflow:hidden; background:var(--color-slate-950); }
.dialog { display:flex; flex:1; min-width:0; min-height:0; flex-direction:column; width:100%; overflow:hidden; padding:18px; background:var(--color-slate-900); color:var(--color-slate-200); gap:12px; }
.header,.toolbar,.actions { display:flex; align-items:center; gap:8px; }
.header { justify-content:space-between; }
.header h3 { display:flex; align-items:center; gap:9px; font-size:var(--text-sm); font-weight:var(--font-weight-semibold); }
.header h3 i { color:var(--color-brand-500); }
.subtitle,.help { color:var(--color-slate-400); font-size:11px; }
.subtitle { margin-top:5px; }
.toolbar { overflow:auto; flex-direction:column; align-items:stretch; font-size:13px; padding:12px; background:var(--color-slate-950); }
.controls,.backdrop { display:none; }
.alerts { grid-column:1/-1; display:grid; gap:6px; max-height:120px; overflow:auto; font-size:12px; }
.zoom { position:absolute; right:250px; top:10px; display:flex; flex-direction:column; gap:4px; }
.zoom button,.controls button { display:flex; align-items:center; justify-content:center; gap:6px; min-width:36px; min-height:36px; border-radius:9px; border:1px solid var(--color-slate-700); color:var(--color-slate-100); background:var(--color-slate-900); }
.zoom button { font-size:17px; }
.zoom i { font-size:13px; }
.tool { display:flex; gap:7px; align-items:center; flex-shrink:0; padding:8px 10px; border-radius:var(--radius-md); border:1px solid var(--color-slate-700); background:var(--color-slate-950); color:var(--color-slate-200); text-align:left; font-size:11px; }
.tool i { color:var(--color-brand-400); }
.tool:hover { border-color:var(--color-brand-500); }
.tool:disabled { opacity:.4; }
.actions { flex-wrap:wrap; }
.secondary { display:inline-flex; gap:7px; align-items:center; padding:8px 10px; border:1px solid var(--color-slate-700); border-radius:var(--radius-md); background:var(--color-slate-800); color:var(--color-slate-100); font-size:11px; }
.secondary:hover { background:var(--color-slate-700); }
.layout { display:grid; position:relative; grid-template-columns:minmax(165px,20%) minmax(0,1fr) 228px; grid-template-rows:minmax(0,1fr) auto; gap:12px; overflow:hidden; min-height:0; flex:1; }
.diagramViewport { min-height:0; overflow:hidden; border:1px solid var(--color-slate-800); border-radius:var(--radius-md); background:light-dark(#f6f8fb, #0b1220); }
.diagramViewport svg { display:block; width:100%; height:100%; min-height:0; touch-action:none; user-select:none; }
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
@media(max-width:1024px) {
  .dialog { position:relative; padding:0; gap:0; }
  .header,.actions .help { display:none; }
  .layout { display:block; position:static; }
  .diagramViewport { height:100%; border:0; border-radius:0; }
  .actions,.controls,.zoom { position:absolute; z-index:2; gap:6px; }
  .actions { left:10px; bottom:60px; flex-direction:column; }
  .actions button { width:38px; height:38px; justify-content:center; font-size:0; gap:0; padding:0; }
  .actions i { font-size:15px; }
  .toolbar,.inspector,.alerts { overscroll-behavior:contain; }
  .zoom { top:auto; bottom:60px; right:10px; }
  .controls { display:flex; inset:0; align-items:flex-end; justify-content:center; padding:10px; pointer-events:none; }
  .controls button { pointer-events:auto; font-size:12px; padding:0 10px; height:40px; }
  .controls button:first-child { position:absolute; top:10px; left:10px; height:36px; color:var(--color-brand-400); }
  .controls button[aria-expanded=true] { border-color:var(--color-brand-400); color:var(--color-brand-400); }
  .backdrop { display:block; position:absolute; inset:0; z-index:5; background:#02061766; }
  .controls:has([aria-expanded=true]) { z-index:8; }
  .toolbar,.inspector,.alerts {
    display:none; position:absolute; z-index:7; top:56px; bottom:60px; padding:14px;
    background:var(--color-slate-950); overflow:auto; border:1px solid var(--color-slate-700);
  }
  .toolbar { left:0; width:min(270px,85%); border-radius:0 14px 14px 0; }
  .inspector { right:0; width:min(290px,85%); border-radius:14px 0 0 14px; }
  .alerts { top:auto; left:10px; right:10px; border-radius:14px; max-height:calc(100% - 116px); flex-direction:column; gap:8px; }
  .open { display:flex; }
  .tool,.inspector input,.inspector select,.danger { min-height:40px; font-size:13px; }
  .tool i { width:18px; text-align:center; }
}
@media(max-width:560px) {
  .controls button:first-child span { display:none; }
}
@media(max-width:1024px) and (max-height:480px) {
  .actions { flex-direction:row; }
  .controls { padding:8px; }
  .controls button { padding:0 6px; min-height:34px; height:36px; }
  .actions { top:10px; bottom:auto; left:64px; }
  .controls button:first-child span { display:none; }
  .zoom { top:58px; bottom:auto; }
}
</style>
