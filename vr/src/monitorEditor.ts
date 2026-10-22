import {
  BufferAttribute, CanvasTexture, DoubleSide, LinearFilter, Mesh, MeshBasicMaterial,
  Raycaster, SRGBColorSpace, Vector2, Vector3, type Group, type Intersection, type Material,
} from 'three'
import type { World } from '@iwsdk/core'
import { blockDefinitions } from '@/data/blocks'
import { generateArduinoCode } from '@/services/arduinoCode'
import { useWorkspaceStore } from '@/stores/workspace'
import { useDebuggerStore } from '@/stores/debugger'
import { useProjectsStore } from '@/stores/projects'
import { useSimulatorStore } from '@/stores/simulator'
import type { Block, BlockCategory, BlockKey, FieldDefinition, FieldValue } from '@/types/blocks'
import { EDITOR_WIDTH, MONITOR_WIDTH, MONITOR_HEIGHT, monitorPointFromUv, type MonitorPoint } from './monitorLayout'
import { fieldLabel } from './projection'
import { CRT_SHUTDOWN_MAP_FRAGMENT, crtShutdownProgress } from './monitorShutdown'

type ZoneKind = 'category' | 'categoryPrev' | 'categoryNext' | 'palette' | 'block' | 'field' | 'tab' | 'dropdown' | 'dropdownPrev' | 'dropdownNext' | 'codePrev' | 'codeNext' | 'delete' | 'breakpoint' | 'trayPrev' | 'trayNext' | 'search'
type Zone = {
  x: number; y: number; w: number; h: number; kind: ZoneKind;
  key?: BlockKey; id?: string; name?: string; value?: FieldValue; category?: BlockCategory; tab?: 'debug' | 'cpp'
  parentId?: string | null; index?: number
}
type Drag = { start: MonitorPoint; point: MonitorPoint; zone: Zone; moved: boolean }
type InputKind = 'text' | 'number' | 'search'

const blockColors: Record<string, string> = {
  setup: '#E6A02C', loop: '#E49A2D', logic: '#885EDD', variable: '#BA54C3',
  constant: '#9862D4', operation: '#5E7EE0', io: '#3278C7', delay: '#30A46F',
  serial: '#249AAB', servo: '#397EA0', matrix: '#379B8B',
}
const categories: { key: BlockCategory; label: string; color: string }[] = [
  { key: 'program', label: 'Programme', color: '#F7B44B' },
  { key: 'conditions', label: 'Contrôle', color: '#D99B37' },
  { key: 'loops', label: 'Boucles', color: '#E8A042' },
  { key: 'logic', label: 'Logique', color: '#8669DD' },
  { key: 'variables', label: 'Variables', color: '#C96AB7' },
  { key: 'pins', label: 'Entrées / Sorties', color: '#4E98DB' },
  { key: 'sensors', label: 'Capteurs', color: '#3FC8AC' },
  { key: 'lcd_text', label: 'Affichage', color: '#59B9E5' },
  { key: 'timing', label: 'Temps', color: '#718FF2' },
  { key: 'functions', label: 'Fonctions', color: '#AC76D6' },
  { key: 'math', label: 'Mathématiques', color: '#6682D6' },
  { key: 'serial', label: 'Communication', color: '#3CC0BE' },
]
// All block families remain available, including those outside the short favourites list.
for (const definition of Object.values(blockDefinitions)) {
  if (!categories.some(category => category.key === definition.category)) {
    categories.push({ key: definition.category, label: definition.category.replaceAll('_', ' '), color: '#67A8CE' })
  }
}

/** Planar UV fallback when the FBX screen face has no usable authored UVs. */
export function screenUvAttribute(mesh: Mesh): void {
  const geometry = mesh.geometry
  if (geometry.getAttribute('uv')) return
  const positions = geometry.getAttribute('position')
  if (!positions) throw new Error('La dalle FBX ne possède pas de positions de sommets.')
  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  const spans = [
    box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z,
  ]
  const axes = [0, 1, 2].sort((a, b) => (spans[b] ?? 0) - (spans[a] ?? 0))
  const uAxis = axes[0]!
  const vAxis = axes[1]!
  const uvs = new Float32Array(positions.count * 2)
  for (let i = 0; i < positions.count; i++) {
    const values = [positions.getX(i), positions.getY(i), positions.getZ(i)]
    const min = [box.min.x, box.min.y, box.min.z]
    uvs[2 * i] = ((values[uAxis] ?? 0) - (min[uAxis] ?? 0)) / (spans[uAxis] || 1)
    uvs[2 * i + 1] = ((values[vAxis] ?? 0) - (min[vAxis] ?? 0)) / (spans[vAxis] || 1)
  }
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
}

/**
 * The real curved FBX mesh carries the texture; NO rectangular plane is added.
 * All mouse/touch/controller rays hit the same triangulated screen and use UVs.
 * Mutations operate on the existing flat editor's Pinia stores.
 */
export class CurvedMonitorEditor {
  readonly mesh: Mesh
  private readonly workspace = useWorkspaceStore()
  private readonly projects = useProjectsStore()
  private readonly debuggerStore = useDebuggerStore()
  private readonly simulator = useSimulatorStore()
  private readonly canvas = document.createElement('canvas')
  private readonly context: CanvasRenderingContext2D
  private readonly texture: CanvasTexture
  private readonly material: MeshBasicMaterial
  private readonly previousMaterial: Material | Material[]
  private readonly shutdownUniform = { value: 0 }
  private shuttingDown = false
  private shutdownStartedAt = 0
  private shutdownFrame = 0
  private readonly raycaster = new Raycaster()
  private occluder: Mesh | null = null
  private readonly pointer = new Vector2()
  private readonly zones: Zone[] = []
  private readonly controllers: Group[] = []
  private readonly releases: (() => void)[] = []
  private stopXRFrame: () => void
  private active = false
  private tab: 'debug' | 'cpp' = 'debug'
  private category: BlockCategory = 'program'
  private selectedBlockId: string | null = null
  private scroll = 0
  private paletteScroll = 0
  private trayScroll = 0
  private dropdownScroll = 0
  private rightScroll = 0
  private query = ''
  private openedDropdown: Zone | null = null
  private drag: Drag | null = null
  private xrIndex: number | null = null
  private input: HTMLInputElement
  private inputZone: Zone | null = null
  private status = ''
  private stamp = 0

  constructor(
    private readonly world: World, root: Group,
    private readonly changed: () => void,
  ) {
    let found: Mesh | null = null
    root.traverse(object => {
      const name = object.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('_', ' ').toLowerCase()
      if (object instanceof Mesh && /ecran.*dalle.*noire|dalle.*noire|screen.*panel/.test(name)) found = object
    })
    if (!found) throw new Error('Dalle noire incurvée absente du modèle FBX.')
    this.mesh = found
    screenUvAttribute(this.mesh)
    this.canvas.width = MONITOR_WIDTH
    this.canvas.height = MONITOR_HEIGHT
    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D indisponible pour l’éditeur VR.')
    this.context = ctx
    this.texture = new CanvasTexture(this.canvas)
    this.texture.colorSpace = SRGBColorSpace
    this.texture.magFilter = LinearFilter
    this.texture.anisotropy = 8
    this.material = new MeshBasicMaterial({ map: this.texture, side: DoubleSide })
    // Use the same WebGL fragment program on the curved screen in browser
    // and Meta Quest WebXR. Only the shared progress uniform changes per frame.
    this.material.onBeforeCompile = shader => {
      shader.uniforms.uCrtShutdown = this.shutdownUniform
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uCrtShutdown;')
        .replace('#include <map_fragment>', CRT_SHUTDOWN_MAP_FRAGMENT)
    }
    this.previousMaterial = this.mesh.material
    this.input = document.createElement('input')
    this.input.className = 'vr-monitor-native-input'
    this.input.setAttribute('aria-label', 'Saisie sur le moniteur ArduinoBlock Studio')
    this.input.autocomplete = 'off'
    document.body.appendChild(this.input)
    this.input.addEventListener('input', this.onInput)
    this.input.addEventListener('keydown', this.onInputKeyDown)
    this.input.addEventListener('blur', this.onInputBlur)

    window.addEventListener('pointerdown', this.onPointerDown, true)
    window.addEventListener('pointermove', this.onPointerMove, true)
    window.addEventListener('pointerup', this.onPointerUp, true)
    window.addEventListener('pointercancel', this.onPointerCancel, true)
    window.addEventListener('wheel', this.onWheel, { capture: true, passive: false })
    // WebXR controller input is native (selectstart/end), not a synthetic DOM click.
    for (let index = 0; index < 2; index++) {
      const controller = this.world.renderer.xr.getController(index)
      this.controllers.push(controller)
      const start = () => {
        if (!this.active) return
        const point = this.hitController(index)
        if (point) { this.xrIndex = index; this.press(point) }
      }
      const end = () => {
        if (this.xrIndex !== index) return
        const point = this.hitController(index) ?? this.drag?.point ?? null
        if (point) this.release(point)
        this.xrIndex = null
      }
      controller.addEventListener('selectstart', start)
      controller.addEventListener('selectend', end)
      this.releases.push(() => {
        controller.removeEventListener('selectstart', start)
        controller.removeEventListener('selectend', end)
      })
    }
    this.stopXRFrame = this.world.onXRFrame(() => {
      // window.requestAnimationFrame can pause during immersive WebXR:
      // advance the exact same shader timeline on Quest's XR render loop.
      this.advanceShutdown(performance.now())
      if (!this.active || this.xrIndex === null || !this.drag) return
      const point = this.hitController(this.xrIndex)
      if (point) this.dragTo(point)
    })
    this.redraw()
  }

  setVisible(value: boolean): void {
    // Showing again, leaving the scene or disposing cancels a pending shutdown
    // so a delayed frame cannot hide the newly opened editor.
    this.cancelShutdown()
    this.active = value
    this.mesh.material = value ? this.material : this.previousMaterial
    this.drag = null
    this.openedDropdown = null
    if (!value) this.input.blur()
    else this.redraw()
  }

  /** Animate the image to a central beam before returning to black FBX glass. */
  shutdown(): void {
    if (!this.active || this.shuttingDown) return
    this.active = false // instantly disable mouse/touch/XR editor hitboxes
    this.drag = null
    this.xrIndex = null
    this.openedDropdown = null
    this.input.blur()
    this.shuttingDown = true
    this.shutdownStartedAt = performance.now()
    this.shutdownUniform.value = 0
    // This frame loop is used on desktop; on Quest, onXRFrame also drives it.
    this.shutdownFrame = window.requestAnimationFrame(this.animateShutdown)
  }

  private readonly animateShutdown = (): void => {
    this.shutdownFrame = 0
    this.advanceShutdown(performance.now())
    if (this.shuttingDown) {
      this.shutdownFrame = window.requestAnimationFrame(this.animateShutdown)
    }
  }

  private advanceShutdown(now: number): void {
    if (!this.shuttingDown) return
    this.shutdownUniform.value = crtShutdownProgress(now - this.shutdownStartedAt)
    if (this.shutdownUniform.value < 1) return
    this.shuttingDown = false
    if (this.shutdownFrame) {
      window.cancelAnimationFrame(this.shutdownFrame)
      this.shutdownFrame = 0
    }
    this.mesh.material = this.previousMaterial
  }

  private cancelShutdown(): void {
    this.shuttingDown = false
    if (this.shutdownFrame) {
      window.cancelAnimationFrame(this.shutdownFrame)
      this.shutdownFrame = 0
    }
    this.shutdownUniform.value = 0
  }

  /** Stop rays on the physical Stream Deck from reaching the monitor behind it. */
  setOccluder(mesh: Mesh | null): void { this.occluder = mesh }

  get visible(): boolean { return this.active }
  get currentTab(): 'debug' | 'cpp' { return this.tab }

  /** Used by FPS navigation to avoid stealing clicks and touch drags on the monitor. */
  hitBrowserEvent(event: PointerEvent): boolean {
    return this.active && this.hitBrowser(event) !== null
  }

  /**
   * Browser cursor feedback is resolved from the SAME UV hitboxes used for clicks,
   * inputs, drag/drop and dropdowns. Blank pixels remain visually non-interactive.
   */
  hoverBrowserAt(clientX: number, clientY: number): { onScreen: boolean; interactive: boolean; focusable: boolean } | null {
    if (!this.active) return null
    const point = this.hitBrowserAt(clientX, clientY)
    if (!point) return null
    const zone = this.getZone(point)
    if (!zone) return { onScreen: true, interactive: false, focusable: false }
    const block = zone.kind === 'field' ? this.workspace.findBlock(zone.id ?? '') : undefined
    const field = block ? blockDefinitions[block.key].fields?.find(def => def.name === zone.name) : undefined
    const focusable = zone.kind === 'search' ||
      (zone.kind === 'field' && (field?.type === 'text' || field?.type === 'number'))
    return { onScreen: true, interactive: true, focusable }
  }

  redraw(): void {
    // Freeze the last live texture while the GPU squeezes it into a line.
    if (this.shuttingDown) return
    if (!this.active && !this.stamp) { this.stamp++; return }
    const ctx = this.context
    this.zones.length = 0
    ctx.fillStyle = '#0B1929'
    ctx.fillRect(0, 0, MONITOR_WIDTH, MONITOR_HEIGHT)
    this.rect(0, 0, 208, MONITOR_HEIGHT, '#142438')
    this.rect(208, 0, EDITOR_WIDTH - 208, MONITOR_HEIGHT, '#101E31')
    this.rect(EDITOR_WIDTH, 0, MONITOR_WIDTH - EDITOR_WIDTH, MONITOR_HEIGHT, '#14273C')
    this.line(EDITOR_WIDTH, 0, EDITOR_WIDTH, MONITOR_HEIGHT, '#53A3B5', 3)
    this.drawPalette()
    this.drawWorkspace()
    this.drawRightPanel()
    if (this.status) this.label(this.status, 230, MONITOR_HEIGHT - 105, 16, '#FFB3B3')
    if (this.drag?.moved) {
      const zone = this.drag.zone
      const label = zone.kind === 'palette' ? blockDefinitions[zone.key!].title :
        this.workspace.findBlock(zone.id ?? '') ? blockDefinitions[this.workspace.findBlock(zone.id!)!.key].title : ''
      this.rect(this.drag.point.x - 30, this.drag.point.y - 20, Math.min(390, 32 + label.length * 13), 44, '#3B70B7')
      this.label(label, this.drag.point.x - 17, this.drag.point.y + 9, 19, '#FFFFFF', true)
    }
    if (this.openedDropdown) this.drawDropdown(this.openedDropdown)
    this.texture.needsUpdate = true
  }

  private zone(z: Zone): void { this.zones.push(z) }
  private rect(x: number, y: number, w: number, h: number, fill: string): void {
    this.context.fillStyle = fill
    this.context.fillRect(x, y, w, h)
  }
  private line(x: number, y: number, endX: number, endY: number, color: string, width = 1): void {
    this.context.strokeStyle = color; this.context.lineWidth = width
    this.context.beginPath(); this.context.moveTo(x, y); this.context.lineTo(endX, endY); this.context.stroke()
  }
  private label(value: string, x: number, y: number, size = 20, color = '#DFEAF5', bold = false, max = Infinity): void {
    const ctx = this.context
    ctx.fillStyle = color
    ctx.font = (bold ? '700 ' : '500 ') + size + 'px system-ui, sans-serif'
    ctx.fillText(value.length > max ? value.slice(0, Math.max(0, max - 1)) + '…' : value, x, y)
  }
  private chip(text: string, x: number, y: number, w: number, fill = '#234866'): void {
    this.rect(x, y, w, 30, fill)
    this.label(text, x + 8, y + 22, 17, '#F2F6FF', true, 20)
  }

  private drawPalette(): void {
    this.label('BLOCS', 17, 35, 25, '#F3FAFF', true)
    this.rect(10, 48, 188, 37, '#253D51')
    this.label(this.query || 'Rechercher…', 18, 73, 17, this.query ? '#FFFFFF' : '#A5B9CC')
    this.zone({ kind: 'search', x: 9, y: 48, w: 190, h: 38 })
    const filtered = categories.filter(item => item.label.toLowerCase().includes(this.query.toLowerCase()))
    filtered.forEach((item, index) => {
      const y = 96 + index * 35 - this.paletteScroll
      if (y < 87 || y > MONITOR_HEIGHT - 39) return
      if (this.category === item.key) this.rect(0, y - 3, 206, 34, '#253F59')
      this.rect(17, y + 5, 13, 13, item.color)
      this.label(item.label, 43, y + 21, 18)
      this.zone({ kind: 'category', category: item.key, x: 2, y: y - 4, w: 203, h: 34 })
    })
    this.rect(176, 88, 31, 33, '#29475F')
    this.label('↑', 181, 113, 25, '#EAF5FF', true)
    this.zone({ kind: 'categoryPrev', x: 176, y: 88, w: 31, h: 33 })
    this.rect(176, MONITOR_HEIGHT - 80, 31, 33, '#29475F')
    this.label('↓', 181, MONITOR_HEIGHT - 56, 25, '#EAF5FF', true)
    this.zone({ kind: 'categoryNext', x: 176, y: MONITOR_HEIGHT - 80, w: 31, h: 33 })
    this.rect(0, MONITOR_HEIGHT - 43, 207, 43, '#152D40')
    this.label('Projet : ' + (this.projects.activeProject?.name ?? '—'), 11, MONITOR_HEIGHT - 17, 15, '#95C0D2', false, 23)
  }

  private drawWorkspace(): void {
    const ctx = this.context
    ctx.fillStyle = '#284158'
    for (let x = 232; x < EDITOR_WIDTH; x += 29) {
      for (let y = 19; y < MONITOR_HEIGHT; y += 29) {
        ctx.fillRect(x, y, 2, 2)
      }
    }
    this.label('ÉDITEUR VISUEL', 228, 34, 20, '#86B9D0', true)
    this.label(String(this.workspace.blockCount) + ' blocs', 878, 34, 16, '#80A8C4')
    // Block tray remains INSIDE the editor's 2/3 share.
    const keys = (Object.keys(blockDefinitions) as BlockKey[])
      .filter(key => blockDefinitions[key].category === this.category && blockDefinitions[key].title.toLowerCase().includes(this.query.toLowerCase()))
    const trayY = MONITOR_HEIGHT - 91
    this.rect(211, trayY, EDITOR_WIDTH - 214, 91, '#1C324A')
    this.label('AJOUTER UN BLOC  ·  glisser dans le programme', 224, trayY + 23, 16, '#A8C8DD', true)
    this.trayScroll = Math.min(this.trayScroll, Math.max(0, keys.length - 1))
    this.label('‹', 218, trayY + 68, 31, '#E3EFFF', true)
    this.zone({ kind: 'trayPrev', x: 211, y: trayY + 36, w: 30, h: 44 })
    let trayX = 249
    for (const key of keys.slice(this.trayScroll, this.trayScroll + 5)) {
      const title = blockDefinitions[key].title
      const width = Math.min(230, Math.max(112, title.length * 10 + 24))
      if (trayX + width > EDITOR_WIDTH - 46) break
      this.rect(trayX, trayY + 37, width, 42, blockColors[blockDefinitions[key].color] ?? '#3784A8')
      this.label(title, trayX + 8, trayY + 64, 16, '#FFFFFF', true, 18)
      this.zone({ kind: 'palette', key, x: trayX, y: trayY + 36, w: width, h: 44 })
      trayX += width + 8
    }
    this.label('›', EDITOR_WIDTH - 34, trayY + 68, 31, '#E3EFFF', true)
    this.zone({ kind: 'trayNext', x: EDITOR_WIDTH - 40, y: trayY + 36, w: 37, h: 44 })
    const rows: { block: Block; depth: number; parentId: string | null; index: number }[] = []
    const collect = (list: readonly Block[], depth: number, parentId: string | null) => {
      list.forEach((block, index) => {
        rows.push({ block, depth, parentId, index })
        collect(block.children, depth + 1, block.id)
      })
    }
    collect(this.workspace.blocks, 0, null)
    const rowHeight = 63
    const maxScroll = Math.max(0, rows.length * rowHeight - (trayY - 57))
    this.scroll = Math.max(0, Math.min(this.scroll, maxScroll))
    rows.forEach(({ block, depth, parentId, index }, position) => {
      const y = 57 + position * rowHeight - this.scroll
      if (y < 46 || y + 55 >= trayY) return
      const x = 235 + Math.min(depth, 5) * 37
      const width = EDITOR_WIDTH - x - 20
      const active = block.id === this.selectedBlockId
      this.rect(x, y, width, 52, blockColors[blockDefinitions[block.key].color] ?? '#467FBA')
      if (active) { this.line(x, y, x + width, y, '#FFFFFF', 3); this.line(x, y + 52, x + width, y + 52, '#FFFFFF', 2) }
      this.label(blockDefinitions[block.key].title, x + 13, y + 23, 20, '#FFFFFF', true, 35)
      this.zone({ kind: 'block', id: block.id, parentId, index, x, y, w: width, h: 52 })
      const fields = blockDefinitions[block.key].fields ?? []
      let fieldX = x + 12
      for (const field of fields.slice(0, 3)) {
        const val = fieldLabel(block.fields[field.name] ?? field.default)
        const fieldText = field.name + ' : ' + val
        const chipWidth = Math.min(212, Math.max(99, fieldText.length * 10 + 22))
        if (fieldX + chipWidth > x + width - 3) break
        this.chip(fieldText, fieldX, y + 25, chipWidth, '#20416A')
        this.zone({ kind: 'field', id: block.id, name: field.name, x: fieldX, y: y + 25, w: chipWidth, h: 30 })
        fieldX += chipWidth + 6
      }
      this.zone({ kind: 'breakpoint', id: block.id, x: x + width - 27, y: y + 2, w: 25, h: 24 })
      this.rect(x + width - 22, y + 8, 12, 12, this.debuggerStore.breakpointIds.includes(block.id) ? '#F66A6A' : '#264566')
    })
    if (!rows.length) this.label('Glissez un bloc ici pour commencer', 320, 183, 23, '#91B6CA')
    if (this.selectedBlockId) {
      this.rect(749, 8, 255, 39, '#213E53')
      this.label('✕ Supprimer le bloc', 763, 35, 17, '#F6B6BD', true)
      this.zone({ kind: 'delete', id: this.selectedBlockId, x: 749, y: 8, w: 255, h: 40 })
    }
  }

  private drawRightPanel(): void {
    const x = EDITOR_WIDTH + 12
    this.rect(x, 11, 244, 54, this.tab === 'debug' ? '#2B5C77' : '#21384D')
    this.label('Debug', x + 72, 45, 25, '#F4F9FF', true)
    this.zone({ kind: 'tab', tab: 'debug', x, y: 11, w: 244, h: 54 })
    this.rect(x + 253, 11, 235, 54, this.tab === 'cpp' ? '#2B5C77' : '#21384D')
    this.label('Code C++', x + 285, 45, 24, '#F4F9FF', true)
    this.zone({ kind: 'tab', tab: 'cpp', x: x + 253, y: 11, w: 235, h: 54 })
    this.line(x, 80, MONITOR_WIDTH - 12, 80, '#38617C', 2)
    if (this.tab === 'cpp') {
      let code: string
      try { code = generateArduinoCode(this.workspace.blocks, false, this.projects.selectedLibraries) }
      catch (error) { code = error instanceof Error ? error.message : String(error) }
      this.label('SKETCH ARDUINO · lecture seule', x + 6, 105, 18, '#8DB4CB', true)
      this.rect(x, 118, 486, MONITOR_HEIGHT - 131, '#0A182B')
      const lines = code.split('\n')
      const start = Math.max(0, Math.floor(this.rightScroll / 25))
      lines.slice(start, start + 14).forEach((line, i) => {
        this.label(String(i + start + 1).padStart(3) + '  ' + line.replaceAll('\t', '  '), x + 9, 144 + 24 * i, 15, '#BCE6BD', false, 61)
      })
      this.rect(x + 325, MONITOR_HEIGHT - 44, 77, 36, '#2D526A')
      this.label('▲', x + 347, MONITOR_HEIGHT - 17, 24, '#ECF6FF', true)
      this.zone({ kind: 'codePrev', x: x + 325, y: MONITOR_HEIGHT - 44, w: 77, h: 36 })
      this.rect(x + 405, MONITOR_HEIGHT - 44, 77, 36, '#2D526A')
      this.label('▼', x + 426, MONITOR_HEIGHT - 17, 24, '#ECF6FF', true)
      this.zone({ kind: 'codeNext', x: x + 405, y: MONITOR_HEIGHT - 44, w: 77, h: 36 })
      return
    }
    this.label('MONITEUR SÉRIE / ÉVÉNEMENTS', x + 7, 105, 18, '#8DB4CB', true)
    this.rect(x, 118, 486, 251, '#0B1B2D')
    const logs = [
      ...this.simulator.serialLines.map((text, index) => ({ text, at: Date.now() - (this.simulator.serialLines.length - index) * 1000 })),
      ...this.debuggerStore.events,
    ].slice(-9)
    if (!logs.length) this.label('Aucun événement pour le moment', x + 15, 152, 19, '#A1B7CD')
    logs.forEach((event, i) => {
      const tm = new Date(event.at).toLocaleTimeString('fr-FR')
      this.label(tm + '  ' + event.text, x + 12, 148 + i * 24, 16, '#C6E5F2', false, 49)
    })
    this.label('ÉTAT DE LA SIMULATION', x + 7, 407, 18, '#8DB4CB', true)
    this.rect(x, 421, 486, 95, '#21374B')
    this.label(this.simulator.running ? '● Simulation active' : '○ Simulation arrêtée', x + 15, 452, 20, this.simulator.running ? '#68D8AF' : '#CAD9E7', true)
    this.label(this.debuggerStore.paused ? 'Débogueur : pause' : this.debuggerStore.enabled ? 'Débogueur : actif' : 'Débogueur : inactif',
      x + 15, 488, 17, '#C1D8E7')
  }

  private drawDropdown(zone: Zone): void {
    const block = this.workspace.findBlock(zone.id ?? '')
    const def = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === zone.name)
    if (!def || def.type !== 'select') return
    // Float OVER other blocks with large touch/raycast targets, never cycle silently.
    const listX = Math.min(zone.x, MONITOR_WIDTH - 296)
    const options = def.options ?? []
    const listY = Math.max(12, Math.min(zone.y + zone.h + 4, MONITOR_HEIGHT - 12 - Math.min(options.length, 7) * 47))
    if (options.length > 7) {
      this.rect(listX, listY - 39, 292, 37, '#20374F')
      this.label('▲', listX + 12, listY - 11, 22, '#FFFFFF', true)
      this.zone({ kind: 'dropdownPrev', x: listX, y: listY - 39, w: 55, h: 36 })
      this.label(String(this.dropdownScroll + 1) + '–' + String(Math.min(options.length, this.dropdownScroll + 7)) + '/' + options.length,
        listX + 83, listY - 13, 18, '#C8DFEC')
      this.label('▼', listX + 263, listY - 11, 22, '#FFFFFF', true)
      this.zone({ kind: 'dropdownNext', x: listX + 238, y: listY - 39, w: 54, h: 36 })
    }
    options.slice(this.dropdownScroll, this.dropdownScroll + 7).forEach((option, i) => {
      const y = listY + i * 47
      this.rect(listX, y, 292, 45, i % 2 ? '#29435E' : '#365474')
      this.label(String(option), listX + 15, y + 30, 21, '#FFFFFF', true)
      this.zone({ kind: 'dropdown', x: listX, y, w: 292, h: 46, id: zone.id, name: zone.name, value: option })
    })
  }

  private getZone(point: MonitorPoint): Zone | null {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const zone = this.zones[i]!
      if (point.x >= zone.x && point.y >= zone.y && point.x <= zone.x + zone.w && point.y <= zone.y + zone.h) {
        if (this.openedDropdown && !['dropdown', 'dropdownPrev', 'dropdownNext'].includes(zone.kind)) return null
        return zone
      }
    }
    return null
  }

  private press(point: MonitorPoint): void {
    const zone = this.getZone(point)
    if (!zone && this.openedDropdown) { this.openedDropdown = null; this.redraw(); return }
    if (zone) this.drag = { start: point, point, zone, moved: false }
  }

  private dragTo(point: MonitorPoint): void {
    if (!this.drag) return
    this.drag.point = point
    const d = this.drag
    if (Math.hypot(point.x - d.start.x, point.y - d.start.y) > 22 &&
      (d.zone.kind === 'block' || d.zone.kind === 'palette')) d.moved = true
    if (d.moved) this.redraw()
  }

  private release(point: MonitorPoint): void {
    const drag = this.drag
    this.drag = null
    if (!drag) return
    if (drag.moved) {
      const target = this.zones.find(zone => zone.kind === 'block' && zone.id !== drag.zone.id &&
        point.x >= zone.x && point.y >= zone.y && point.x < zone.x + zone.w && point.y < zone.y + zone.h)
      const targetBlock = target?.id ? this.workspace.findBlock(target.id) : null
      // Dropping onto the body of a container nests its child; dropping before
      // a normal row preserves the flat editor's ordered sibling semantics.
      const nest = !!targetBlock && blockDefinitions[targetBlock.key].type === 'container' &&
        point.x > (target?.x ?? 0) + 60
      const parentId = nest ? targetBlock!.id : target?.parentId ?? null
      const index = nest ? targetBlock!.children.length : target?.index ?? this.workspace.blocks.length
      let ok = false
      if (drag.zone.kind === 'palette' && drag.zone.key) {
        const id = this.workspace.addBlock(drag.zone.key, {}, parentId, index)
        ok = !!id
        if (id) this.selectedBlockId = id
      } else if (drag.zone.kind === 'block' && drag.zone.id) {
        ok = this.workspace.moveBlock(drag.zone.id, parentId, index)
        if (ok) this.selectedBlockId = drag.zone.id
      }
      if (!ok) this.status = 'Connexion de blocs incompatible.'
      else { this.status = ''; this.changed() }
    } else {
      this.activateZone(drag.zone)
    }
    this.redraw()
  }

  private activateZone(zone: Zone): void {
    switch (zone.kind) {
      case 'tab':
        this.tab = zone.tab ?? 'debug'; this.rightScroll = 0; break
      case 'category':
        this.category = zone.category ?? 'program'; this.trayScroll = 0; break
      case 'categoryPrev':
        this.paletteScroll = Math.max(0, this.paletteScroll - 140); break
      case 'categoryNext':
        this.paletteScroll = Math.min(500, this.paletteScroll + 140); break
      case 'dropdownPrev':
        this.dropdownScroll = Math.max(0, this.dropdownScroll - 1); break
      case 'dropdownNext': {
        const block = this.workspace.findBlock(this.openedDropdown?.id ?? '')
        const field = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === this.openedDropdown?.name)
        this.dropdownScroll = Math.min(Math.max(0, (field?.options?.length ?? 0) - 7), this.dropdownScroll + 1)
        break
      }
      case 'codePrev':
        this.rightScroll = Math.max(0, this.rightScroll - 24 * 6); break
      case 'codeNext':
        this.rightScroll += 24 * 6; break
      case 'trayPrev':
        this.trayScroll = Math.max(0, this.trayScroll - 1); break
      case 'trayNext':
        this.trayScroll += 1; break
      case 'block':
        this.selectedBlockId = zone.id ?? null; break
      case 'palette': {
        if (!zone.key) break
        const id = this.workspace.addBlock(zone.key)
        if (id) { this.selectedBlockId = id; this.changed() }
        break
      }
      case 'field': {
        const block = this.workspace.findBlock(zone.id ?? '')
        const definition = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === zone.name)
        if (!block || !definition) break
        if (definition.type === 'select') { this.dropdownScroll = 0; this.openedDropdown = zone }
        else this.focusField(zone, definition)
        break
      }
      case 'dropdown':
        if (zone.id && zone.name && zone.value !== undefined && this.workspace.updateField(zone.id, zone.name, zone.value)) this.changed()
        this.openedDropdown = null
        break
      case 'breakpoint':
        if (zone.id) this.debuggerStore.toggleBreakpoint(zone.id)
        break
      case 'delete':
        if (zone.id && this.workspace.removeBlock(zone.id)) { this.selectedBlockId = null; this.changed() }
        break
      case 'search':
        this.focusField(zone, undefined, 'search')
        break
    }
  }

  private focusField(zone: Zone, definition?: FieldDefinition, override?: InputKind): void {
    const block = this.workspace.findBlock(zone.id ?? '')
    this.inputZone = zone
    const kind = override ?? (definition?.type === 'number' ? 'number' : 'text')
    this.input.type = kind === 'number' ? 'number' : 'text'
    this.input.inputMode = kind === 'number' ? 'decimal' : 'text'
    this.input.value = kind === 'search' ? this.query :
      String(block?.fields[zone.name ?? ''] ?? definition?.default ?? '')
    this.input.focus()
    this.input.select()
  }

  private readonly onInput = (): void => {
    const zone = this.inputZone
    if (!zone) return
    if (zone.kind === 'search') { this.query = this.input.value; this.paletteScroll = 0 }
    else if (zone.id && zone.name) {
      const block = this.workspace.findBlock(zone.id)
      const def = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === zone.name)
      const value = def?.type === 'number' ? Number(this.input.value) : this.input.value
      if (this.input.value !== '' && Number.isFinite(def?.type === 'number' ? value : 0) &&
        this.workspace.updateField(zone.id, zone.name, value)) this.changed()
    }
    this.redraw()
  }
  private readonly onInputKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' || event.key === 'Escape') this.input.blur()
  }
  private readonly onInputBlur = (): void => { this.inputZone = null }

  private hitBrowser(event: PointerEvent | WheelEvent): MonitorPoint | null {
    if (event.target !== this.world.renderer.domElement) return null
    return this.hitBrowserAt(event.clientX, event.clientY)
  }

  private hitBrowserAt(clientX: number, clientY: number): MonitorPoint | null {
    if (!this.active) return null
    const rect = this.world.renderer.domElement.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    // Do not interpret a touch on the browser HUD/joystick as an editor hover.
    if (document.pointerLockElement !== this.world.renderer.domElement &&
      (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom)) return null
    this.pointer.set((clientX - rect.left) / rect.width * 2 - 1,
      -((clientY - rect.top) / rect.height * 2 - 1))
    if (document.pointerLockElement === this.world.renderer.domElement) this.pointer.set(0, 0)
    this.raycaster.setFromCamera(this.pointer, this.world.camera)
    return this.projectHit(this.raycaster.intersectObject(this.mesh, false)[0])
  }

  private hitController(index: number): MonitorPoint | null {
    const controller = this.controllers[index]
    if (!controller) return null
    controller.updateWorldMatrix(true, false)
    const origin = controller.getWorldPosition(new Vector3())
    const direction = new Vector3(0, 0, -1).transformDirection(controller.matrixWorld)
    this.raycaster.set(origin, direction)
    this.raycaster.near = 0.02
    this.raycaster.far = 8
    return this.projectHit(this.raycaster.intersectObject(this.mesh, false)[0])
  }

  private projectHit(hit?: Intersection): MonitorPoint | null {
    if (!hit?.uv) return null
    if (this.occluder?.visible) {
      this.occluder.updateWorldMatrix(true, false)
      const foreground = this.raycaster.intersectObject(this.occluder, false)[0]
      if (foreground && foreground.distance < hit.distance) return null
    }
    return monitorPointFromUv(hit.uv)
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (!this.active || event.button !== 0) return
    const point = this.hitBrowser(event)
    if (!point) return
    this.press(point)
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.drag || this.xrIndex !== null) return
    const point = this.hitBrowser(event)
    if (point) this.dragTo(point)
  }
  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.drag || this.xrIndex !== null) return
    const point = this.hitBrowser(event) ?? this.drag.point
    this.release(point)
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  private readonly onPointerCancel = (): void => {
    if (this.xrIndex === null) this.drag = null
  }
  private readonly onWheel = (event: WheelEvent): void => {
    const point = this.hitBrowser(event)
    if (!point) return
    if (this.openedDropdown) {
      const block = this.workspace.findBlock(this.openedDropdown.id ?? '')
      const field = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === this.openedDropdown?.name)
      this.dropdownScroll = Math.min(Math.max(0, (field?.options?.length ?? 0) - 7),
        Math.max(0, this.dropdownScroll + Math.sign(event.deltaY)))
    } else if (point.x >= EDITOR_WIDTH) this.rightScroll = Math.max(0, this.rightScroll + event.deltaY)
    else if (point.x < 208) this.paletteScroll = Math.max(0, Math.min(500, this.paletteScroll + event.deltaY))
    else if (point.y > MONITOR_HEIGHT - 91) this.trayScroll = Math.max(0, this.trayScroll + Math.sign(event.deltaY))
    else this.scroll = Math.max(0, this.scroll + event.deltaY)
    this.redraw()
    event.preventDefault()
  }

  dispose(): void {
    this.setVisible(false)
    this.stopXRFrame()
    this.releases.forEach(release => release())
    window.removeEventListener('pointerdown', this.onPointerDown, true)
    window.removeEventListener('pointermove', this.onPointerMove, true)
    window.removeEventListener('pointerup', this.onPointerUp, true)
    window.removeEventListener('pointercancel', this.onPointerCancel, true)
    window.removeEventListener('wheel', this.onWheel, true)
    this.input.removeEventListener('input', this.onInput)
    this.input.removeEventListener('keydown', this.onInputKeyDown)
    this.input.removeEventListener('blur', this.onInputBlur)
    this.input.remove()
    this.mesh.material = this.previousMaterial
    this.texture.dispose()
    this.material.dispose()
  }
}
