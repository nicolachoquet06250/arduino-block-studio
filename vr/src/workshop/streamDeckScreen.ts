import type { World } from '@iwsdk/core'
import {
  Box3, CanvasTexture, DoubleSide, LinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  PlaneGeometry, Quaternion, Raycaster, SRGBColorSpace, Vector2, Vector3,
  type Group, type Intersection,
} from 'three'
import {
  DECK_SCREEN_HEIGHT, DECK_SCREEN_WIDTH, DECK_VIEWS, deckButtonAt, deckPointFromUv,
  type DeckAction, type DeckPoint, type DeckView,
} from './streamDeckScreenLayout'
import { CRT_SHUTDOWN_MAP_FRAGMENT, crtShutdownProgress } from '../monitorShutdown'

type Commands = Record<DeckAction, () => void>
type DeckHit = { point: DeckPoint; distance: number }
type PointerFeedback = { onScreen: boolean; interactive: boolean; focusable: boolean }

function normalized(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('_', ' ').toLowerCase()
}

/** Fit an independent texture plane to the flat face of the FBX screen.
 * UVs, drawing and pointer hitboxes then share precisely the same geometry.
 * The FBX materials and its four illuminated physical keys remain untouched.
 */
export function makeStreamDeckDisplay(deck: Group): Mesh<PlaneGeometry, MeshBasicMaterial> {
  deck.updateWorldMatrix(true, true)
  const assemblyBounds = new Box3().setFromObject(deck)
  let screen: Mesh | null = null
  let bestScore = -Infinity
  deck.traverse(object => {
    if (!(object instanceof Mesh)) return
    object.geometry.computeBoundingBox()
    const bounds = object.geometry.boundingBox
    if (!bounds) return
    const spans = bounds.getSize(new Vector3())
    const axes = [spans.x, spans.y, spans.z].sort((a, b) => b - a)
    if (axes[0] <= 0 || axes[1] <= 0 || axes[0] / axes[1] < 1.2 || axes[0] / axes[1] > 3.8) return
    const name = normalized(object.name)
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    const materialNames = materials.map(material => normalized(material.name)).join(' ')
    const named = /ecran|screen|display|dalle|lcd|verre noir|black glass/.test(name + ' ' + materialNames)
    const frame = /bordure|cadre|bezel|frame|bouton|button|knob|molette/.test(name)
    // Size is checked after FBX transformations; local dimensions are often centimetres.
    const worldSize = new Box3().setFromObject(object).getSize(new Vector3())
    const widthRatio = worldSize.x / Math.max(0.001, assemblyBounds.getSize(new Vector3()).x)
    if (widthRatio < 0.42 || widthRatio > 1.1) return
    const centre = new Box3().setFromObject(object).getCenter(new Vector3())
    const heightRatio = (centre.y - assemblyBounds.min.y) / Math.max(0.001, assemblyBounds.max.y - assemblyBounds.min.y)
    const flat = axes[2] / axes[1] < 0.22
    const score = (named ? 100 : 0) + (flat ? 22 : -30) +
      (heightRatio > 0.55 ? 14 : -8) - Math.abs(widthRatio - 0.83) * 25 - (frame ? 80 : 0)
    if (score > bestScore) { bestScore = score; screen = object }
  })

  if (screen && bestScore > 12) {
    const source = screen as Mesh
    source.geometry.computeBoundingBox()
    const bounds = source.geometry.boundingBox!
    const dimensions = bounds.getSize(new Vector3())
    const lengths = [dimensions.x, dimensions.y, dimensions.z]
    const axes = [0, 1, 2].sort((a, b) => lengths[b]! - lengths[a]!)
    // Identify vertical using the object's *world* transform, not FBX local axes.
    const basis = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
    const worldQuaternion = source.getWorldQuaternion(new Quaternion())
    const scoreUp = (index: number) => Math.abs(basis[index]!.clone().applyQuaternion(worldQuaternion).y)
    const vertical = scoreUp(axes[0]!) > scoreUp(axes[1]!) ? axes[0]! : axes[1]!
    const horizontal = axes[0] === vertical ? axes[1]! : axes[0]!
    const u = basis[horizontal]!.clone()
    const v = basis[vertical]!.clone()
    if (u.clone().applyQuaternion(worldQuaternion).x < 0) u.negate()
    if (v.clone().applyQuaternion(worldQuaternion).y < 0) v.negate()
    const normal = u.clone().cross(v).normalize()
    // The outward face points towards the user (+Z from the desk, slightly upward).
    const worldNormal = normal.clone().applyQuaternion(worldQuaternion)
    const outward = worldNormal.dot(new Vector3(0, 0.35, 1)) >= 0 ? 1 : -1
    const matrix = new Matrix4().makeBasis(u, v, normal)
    const width = lengths[horizontal]! * 0.965
    const height = lengths[vertical]! * 0.955
    const display = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial())
    display.name = 'Stream Deck | tactile (UV)'
    display.quaternion.setFromRotationMatrix(matrix)
    display.position.copy(bounds.getCenter(new Vector3())).addScaledVector(normal, outward * Math.max(0.00005, (lengths[axes[2]!] ?? 0) * 0.53))
    source.add(display)
    return display
  }

  // Some FBX exports merge the glass and housing into one mesh without names.
  // Keep a functional fallback glass surface positioned over the upper console
  // instead of incorrectly replacing the material of the entire enclosure.
  console.warn('Dalle Stream Deck non nommée : utilisation de la surface de repli.')
  const size = assemblyBounds.getSize(new Vector3())
  const plane = new Mesh(new PlaneGeometry(size.x * 0.78, Math.min(size.x * 0.46, size.y * 0.67)),
    new MeshBasicMaterial())
  plane.name = 'Stream Deck | tactile (UV fallback)'
  const upperCentre = new Vector3(
    (assemblyBounds.min.x + assemblyBounds.max.x) / 2,
    assemblyBounds.min.y + size.y * 0.68,
    (assemblyBounds.min.z + assemblyBounds.max.z) / 2 + size.z * 0.10,
  )
  plane.position.copy(deck.worldToLocal(upperCentre))
  const worldFacing = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.32)
  plane.quaternion.copy(deck.getWorldQuaternion(new Quaternion()).invert().multiply(worldFacing))
  deck.add(plane)
  return plane
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function icon(ctx: CanvasRenderingContext2D, action: DeckAction, x: number, y: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 17
  if (action === 'undo' || action === 'redo') {
    const direction = action === 'undo' ? 1 : -1
    ctx.scale(direction, 1)
    ctx.strokeStyle = '#EEF2FF'
    ctx.beginPath(); ctx.moveTo(-40, 28); ctx.bezierCurveTo(70, 50, 76, -61, -6, -50); ctx.stroke()
    ctx.fillStyle = '#EEF2FF'
    ctx.beginPath(); ctx.moveTo(-49, -37); ctx.lineTo(-4, -80); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill()
  } else if (action === 'simulate') {
    ctx.fillStyle = '#F7FAFF'
    ctx.beginPath(); ctx.moveTo(-37, -54); ctx.lineTo(53, 0); ctx.lineTo(-37, 54); ctx.closePath(); ctx.fill()
  } else if (action === 'step') {
    ctx.fillStyle = '#9EC5FF'
    for (const [px, py, angle] of [[-31, 20, 0.3], [27, -19, 0.3]] as [number, number, number][]) {
      ctx.save(); ctx.translate(px, py); ctx.rotate(angle)
      rounded(ctx, -16, -34, 32, 62, 13); ctx.fill()
      rounded(ctx, -18, 36, 36, 17, 8); ctx.fill()
      ctx.restore()
    }
  } else {
    ctx.strokeStyle = '#FE737B'
    ctx.fillStyle = '#FE737B'
    rounded(ctx, -34, -35, 68, 84, 30); ctx.fill()
    ctx.beginPath(); ctx.ellipse(0, -41, 26, 22, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath()
    for (const dx of [-46, 46]) for (const dy of [-20, 6, 32]) {
      ctx.moveTo(dx > 0 ? 26 : -26, dy); ctx.lineTo(dx, dy + 11)
    }
    ctx.moveTo(-14, -55); ctx.lineTo(-24, -69)
    ctx.moveTo(14, -55); ctx.lineTo(24, -69)
    ctx.stroke()
    ctx.strokeStyle = '#4A1729'; ctx.lineWidth = 5
    ctx.beginPath(); ctx.moveTo(0, -27); ctx.lineTo(0, 48); ctx.stroke()
  }
  ctx.restore()
}

/** CanvasTexture -> WebGL shader, with mouse/mobile centre gaze and XR rays
 * converted to the very same UV pixel grid that draws the buttons.
 */
export class StreamDeckScreen {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly canvas = document.createElement('canvas')
  private readonly texture: CanvasTexture
  private readonly material: MeshBasicMaterial
  private readonly ctx: CanvasRenderingContext2D
  private readonly raycaster = new Raycaster()
  private readonly pointer = new Vector2()
  private readonly controllers: Group[] = []
  private readonly listeners: (() => void)[] = []
  private readonly stopXRFrame: () => void
  private readonly shaderHover = { value: 0 }
  private readonly shutdownUniform = { value: 0 }
  private shuttingDown = false
  private shutdownStartedAt = 0
  private shutdownFrame = 0
  private view: DeckView = 'main'
  private hovered: DeckAction | null = null
  private pressed: { pointerId: number; action: DeckAction } | null = null
  private xrAction: { controller: number; action: DeckAction } | null = null
  private active = false

  constructor(private readonly world: World, deck: Group, private readonly commands: Commands) {
    this.mesh = makeStreamDeckDisplay(deck)
    // The physical FBX glass stays visible until the monitor UI is opened.
    this.mesh.visible = false
    this.canvas.width = DECK_SCREEN_WIDTH
    this.canvas.height = DECK_SCREEN_HEIGHT
    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D indisponible pour le Stream Deck.')
    this.ctx = ctx
    this.texture = new CanvasTexture(this.canvas)
    this.texture.colorSpace = SRGBColorSpace
    this.texture.magFilter = LinearFilter
    this.texture.anisotropy = 8
    this.material = new MeshBasicMaterial({ map: this.texture, side: DoubleSide, toneMapped: false })
    this.material.onBeforeCompile = shader => {
      shader.uniforms.uDeckHover = this.shaderHover
      shader.uniforms.uCrtShutdown = this.shutdownUniform
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uDeckHover;\nuniform float uCrtShutdown;')
        .replace('#include <map_fragment>', CRT_SHUTDOWN_MAP_FRAGMENT)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 + 0.035 * uDeckHover;')
    }
    this.mesh.material.dispose()
    this.mesh.material = this.material
    window.addEventListener('pointerdown', this.onPointerDown, true)
    window.addEventListener('pointermove', this.onPointerMove, true)
    window.addEventListener('pointerup', this.onPointerUp, true)
    window.addEventListener('pointercancel', this.onPointerCancel, true)
    for (let index = 0; index < 2; index++) {
      const controller = world.renderer.xr.getController(index)
      this.controllers.push(controller)
      const down = () => {
        if (!this.active) return
        const action = deckButtonAt(this.controllerHit(index)?.point ?? { x: -1, y: -1 }, this.view)?.action
        if (action) { this.xrAction = { controller: index, action }; this.pressed = { pointerId: -(index + 1), action }; this.redraw() }
      }
      const up = () => {
        if (this.xrAction?.controller !== index) return
        const action = deckButtonAt(this.controllerHit(index)?.point ?? { x: -1, y: -1 }, this.view)?.action
        if (action === this.xrAction.action) this.activate(action)
        this.xrAction = null; this.pressed = null; this.redraw()
      }
      controller.addEventListener('selectstart', down)
      controller.addEventListener('selectend', up)
      this.listeners.push(() => {
        controller.removeEventListener('selectstart', down)
        controller.removeEventListener('selectend', up)
      })
    }
    this.stopXRFrame = world.onXRFrame(() => {
      // Browser RAF can pause inside WebXR; keep the CRT animation alive on Quest.
      this.advanceShutdown(performance.now())
      if (!this.active || this.xrAction) return
      const action = this.controllers
        .map((_, index) => deckButtonAt(this.controllerHit(index)?.point ?? { x: -1, y: -1 }, this.view)?.action)
        .find(Boolean) ?? null
      this.setHover(action)
    })
    this.redraw()
  }

  setView(view: DeckView): void {
    this.view = view
    this.hovered = null
    this.redraw()
  }

  setVisible(value: boolean): void {
    // Reopening while the CRT beam is collapsing restores the full image.
    this.cancelShutdown()
    this.active = value
    this.mesh.visible = value
    this.pressed = null
    this.xrAction = null
    this.hovered = null
    this.shaderHover.value = 0
    if (value) this.redraw()
  }

  /** Run the same CRT shader/timeline as the curved monitor, then reveal the black FBX glass. */
  shutdown(): void {
    if (!this.active || this.shuttingDown) return
    this.active = false // Reject all browser and XR actions as soon as shutdown begins.
    this.pressed = null
    this.xrAction = null
    this.hovered = null
    this.shaderHover.value = 0
    this.shuttingDown = true
    this.shutdownStartedAt = performance.now()
    this.shutdownUniform.value = 0
    this.shutdownFrame = window.requestAnimationFrame(this.animateShutdown)
  }

  private readonly animateShutdown = (): void => {
    this.shutdownFrame = 0
    this.advanceShutdown(performance.now())
    if (this.shuttingDown) this.shutdownFrame = window.requestAnimationFrame(this.animateShutdown)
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
    this.mesh.visible = false
  }

  private cancelShutdown(): void {
    this.shuttingDown = false
    if (this.shutdownFrame) {
      window.cancelAnimationFrame(this.shutdownFrame)
      this.shutdownFrame = 0
    }
    this.shutdownUniform.value = 0
  }

  get visible(): boolean { return this.active }

  redraw(): void {
    // Do not replace the captured image while its CRT beam is contracting.
    if (this.shuttingDown) return
    const ctx = this.ctx
    const { width, height } = this.canvas
    ctx.fillStyle = '#080C14'; ctx.fillRect(0, 0, width, height)
    const baseGlow = ctx.createLinearGradient(0, 0, width, height)
    baseGlow.addColorStop(0, '#151E2D')
    baseGlow.addColorStop(0.65, '#0A1020')
    baseGlow.addColorStop(1, '#070B13')
    ctx.fillStyle = baseGlow
    rounded(ctx, 19, 18, width - 38, height - 36, 49); ctx.fill()

    for (const button of DECK_VIEWS[this.view]) {
      const { action, x, y, width: w, height: h, label } = button
      const highlighted = this.hovered === action
      const down = this.pressed?.action === action
      const glow = action === 'simulate' ? '#007BFF' : highlighted ? '#4789C4' : '#2D394F'
      if (action === 'simulate' || highlighted) {
        ctx.save()
        ctx.shadowColor = glow; ctx.shadowBlur = action === 'simulate' ? 25 : 13
        rounded(ctx, x, y, w, h, 36)
        ctx.strokeStyle = glow; ctx.lineWidth = 6; ctx.stroke()
        ctx.restore()
      }
      const fill = ctx.createLinearGradient(x, y, x, y + h)
      if (action === 'simulate') {
        fill.addColorStop(0, down ? '#0C2455' : '#152F65')
        fill.addColorStop(1, '#071B40')
      } else {
        fill.addColorStop(0, down ? '#121925' : highlighted ? '#263649' : '#232833')
        fill.addColorStop(1, '#111621')
      }
      ctx.fillStyle = fill
      rounded(ctx, x, y, w, h, 32); ctx.fill()
      ctx.strokeStyle = action === 'simulate' ? '#1C94FF' : highlighted ? '#91B9E3' : '#445167'
      ctx.lineWidth = action === 'simulate' ? 5 : 2
      ctx.stroke()
      icon(ctx, action, x + w / 2, y + (label ? 104 : h / 2))
      if (label) {
        ctx.font = '600 51px system-ui, -apple-system, Segoe UI, sans-serif'
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillStyle = action === 'step' ? '#B6D5FF' : '#F0F3FD'
        ctx.fillText(label, x + w / 2, y + h - 77, w - 45)
      }
    }
    this.texture.needsUpdate = true
  }

  private setHover(action: DeckAction | null): void {
    if (action === this.hovered) return
    this.hovered = action
    this.shaderHover.value = action ? 1 : 0
    this.redraw()
  }

  private project(hit?: Intersection): DeckHit | null {
    return hit?.uv ? { point: deckPointFromUv(hit.uv), distance: hit.distance } : null
  }

  private browserHit(clientX: number, clientY: number): DeckHit | null {
    if (!this.active) return null
    const element = this.world.renderer.domElement
    const rect = element.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const locked = document.pointerLockElement === element
    if (!locked && (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom)) return null
    this.pointer.set(locked ? 0 : 2 * (clientX - rect.left) / rect.width - 1,
      locked ? 0 : 1 - 2 * (clientY - rect.top) / rect.height)
    this.world.camera.updateWorldMatrix(true, false)
    this.mesh.updateWorldMatrix(true, false)
    this.raycaster.setFromCamera(this.pointer, this.world.camera)
    return this.project(this.raycaster.intersectObject(this.mesh, false)[0])
  }

  /** Mobile centre reticle: tapping the canvas also activates the aimed key,
   * while a direct touch on the screen takes precedence.
   */
  private centreTouchHit(): DeckHit | null {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? navigator.maxTouchPoints > 0
    if (!coarse) return null
    const rect = this.world.renderer.domElement.getBoundingClientRect()
    return this.browserHit(rect.left + rect.width / 2, rect.top + rect.height / 2)
  }

  private controllerHit(index: number): DeckHit | null {
    const controller = this.controllers[index]
    if (!controller) return null
    controller.updateWorldMatrix(true, false)
    this.mesh.updateWorldMatrix(true, false)
    this.raycaster.set(controller.getWorldPosition(new Vector3()),
      new Vector3(0, 0, -1).transformDirection(controller.matrixWorld))
    this.raycaster.near = 0.02
    this.raycaster.far = 8
    return this.project(this.raycaster.intersectObject(this.mesh, false)[0])
  }

  hitBrowserEvent(event: PointerEvent): boolean {
    return event.target === this.world.renderer.domElement &&
      (this.browserHit(event.clientX, event.clientY) !== null ||
        (event.pointerType === 'touch' && this.centreTouchHit() !== null))
  }

  hoverBrowserAt(x: number, y: number): PointerFeedback | null {
    const hit = this.browserHit(x, y) ?? this.centreTouchHit()
    if (!hit) { this.setHover(null); return null }
    const action = deckButtonAt(hit.point, this.view)?.action ?? null
    this.setHover(action)
    return { onScreen: true, interactive: !!action, focusable: false }
  }

  private activate(action: DeckAction): void {
    try { this.commands[action]() } finally { this.redraw() }
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || event.target !== this.world.renderer.domElement) return
    const hit = this.browserHit(event.clientX, event.clientY) ??
      (event.pointerType === 'touch' ? this.centreTouchHit() : null)
    if (!hit) return
    const action = deckButtonAt(hit.point, this.view)?.action
    if (action) { this.pressed = { pointerId: event.pointerId, action }; this.redraw() }
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.target !== this.world.renderer.domElement || this.xrAction) return
    const hit = this.browserHit(event.clientX, event.clientY) ??
      (event.pointerType === 'touch' ? this.centreTouchHit() : null)
    const action = deckButtonAt(hit?.point ?? { x: -1, y: -1 }, this.view)?.action ?? null
    this.setHover(action)
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.pressed || this.xrAction || this.pressed.pointerId !== event.pointerId) return
    const hit = this.browserHit(event.clientX, event.clientY) ??
      (event.pointerType === 'touch' ? this.centreTouchHit() : null)
    const action = deckButtonAt(hit?.point ?? { x: -1, y: -1 }, this.view)?.action
    const pressed = this.pressed
    this.pressed = null
    if (action === pressed.action) this.activate(action)
    else this.redraw()
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  private readonly onPointerCancel = (): void => {
    if (this.xrAction) return
    this.pressed = null
    this.setHover(null)
    this.redraw()
  }

  dispose(): void {
    this.setVisible(false)
    this.stopXRFrame()
    this.listeners.forEach(remove => remove())
    window.removeEventListener('pointerdown', this.onPointerDown, true)
    window.removeEventListener('pointermove', this.onPointerMove, true)
    window.removeEventListener('pointerup', this.onPointerUp, true)
    window.removeEventListener('pointercancel', this.onPointerCancel, true)
    this.mesh.parent?.remove(this.mesh)
    this.mesh.geometry.dispose()
    this.texture.dispose()
    this.material.dispose()
  }
}
