import { Raycaster, Vector2, type Camera, type Mesh, type Object3D } from 'three'
import { isReticleTap, reticleState, reticleVisualState, type MonitorPointerTarget, type ReticleState } from './reticleState'

type Action = () => void
type Target = { action: Action; distance: number }

/**
 * A browser-only centre-of-view interaction cursor. It uses the same 3D
 * meshes and callbacks as IWSDK RayInteractable instead of a fake DOM hover.
 * Native stereo XR must not receive a monoscopic fixed-screen overlay.
 */
export class BrowserReticle {
  private readonly raycaster = new Raycaster()
  private readonly centre = new Vector2(0, 0)
  private frame = 0
  private immersive = false
  private disposed = false
  private touchStart: { id: number; x: number; y: number; moved: boolean } | null = null
  private suppressSyntheticClickUntil = 0
  private mousePosition: { x: number; y: number } | null = null
  private touchPosition: { id: number; x: number; y: number } | null = null

  constructor(
    private readonly camera: Camera,
    private readonly canvas: HTMLCanvasElement,
    private readonly indicator: HTMLElement,
    private readonly getTargets: () => readonly Mesh[],
    private readonly headset: boolean,
    private readonly getMonitorTarget?: (x: number, y: number) => MonitorPointerTarget | null,
  ) {
    window.addEventListener('pointerdown', this.onPointerDown, true)
    window.addEventListener('pointermove', this.onPointerMove, true)
    window.addEventListener('pointerup', this.onPointerUp, true)
    window.addEventListener('pointercancel', this.onPointerCancel, true)
    window.addEventListener('click', this.onClick, true)
    window.addEventListener('pointerout', this.onPointerOut, true)
    document.addEventListener('pointerlockchange', this.onPointerLockChange)
    this.indicator.hidden = headset
    this.frame = requestAnimationFrame(this.update)
  }

  private findTarget(): Target | null {
    // The renderer updates scene matrices each frame, but this calculation
    // may also run on a pointer event before the next WebGL paint.
    this.camera.updateWorldMatrix(true, false)
    this.raycaster.setFromCamera(this.centre, this.camera)
    this.raycaster.near = 0.01
    this.raycaster.far = 24

    const targets = this.getTargets().filter(mesh => {
      // Three's raycaster does not reliably exclude invisible ancestors.
      for (let object: Object3D | null = mesh; object; object = object.parent) {
        if (!object.visible) return false
      }
      mesh.updateWorldMatrix(true, false)
      return typeof mesh.userData.vrAction === 'function'
    })
    const hit = this.raycaster.intersectObjects(targets, false)[0]
    const action: unknown = hit?.object.userData.vrAction
    if (!hit || typeof action !== 'function') return null
    return { action: action as Action, distance: hit.distance }
  }

  private readonly update = (): void => {
    if (this.disposed) return
    const hidden = this.headset || this.immersive
    this.indicator.hidden = hidden
    const locked = document.pointerLockElement === this.canvas
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false
    // On touch devices the gaze reticle remains centred while the finger
    // taps or drags; its touchscreen hitboxes still accept direct taps.
    const pointer = locked || coarse ? null : this.touchPosition ?? this.mousePosition
    // In free-mouse mode don't shrink the gaze reticle at screen centre if
    // the real cursor is elsewhere. Locked FPS and touch-only gaze use centre.
    const mayHoverMonitor = locked || !!pointer || coarse
    const rect = this.canvas.getBoundingClientRect()
    const x = pointer?.x ?? rect.left + rect.width / 2
    const y = pointer?.y ?? rect.top + rect.height / 2
    const monitor = hidden || !mayHoverMonitor ? null : this.getMonitorTarget?.(x, y) ?? null
    const spatial = hidden ? null : this.findTarget()
    const visual = reticleVisualState(monitor, spatial?.distance ?? null)
    const state: ReticleState = visual.state
    if (this.indicator.dataset.state !== state) this.indicator.dataset.state = state
    if (this.indicator.dataset.surface !== visual.surface) this.indicator.dataset.surface = visual.surface
    if (this.indicator.dataset.interaction !== visual.interaction) this.indicator.dataset.interaction = visual.interaction
    if (visual.surface === 'monitor') {
      this.indicator.style.left = x + 'px'
      this.indicator.style.top = y + 'px'
    } else {
      this.indicator.style.removeProperty('left')
      this.indicator.style.removeProperty('top')
    }
    // Keep native cursor everywhere else (and do not interfere with touch UI).
    this.canvas.style.cursor = !hidden && visual.surface === 'monitor' && !!this.mousePosition && !locked && !coarse
      ? 'none' : ''
    this.frame = requestAnimationFrame(this.update)
  }

  private activate(): boolean {
    if (this.disposed || this.headset || this.immersive) return false
    const hit = this.findTarget()
    if (reticleState(hit?.distance ?? null) !== 'ready' || !hit) return false
    hit.action()
    return true
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.target !== this.canvas) return
    if (event.pointerType === 'mouse') {
      this.mousePosition = { x: event.clientX, y: event.clientY }
      return
    }
    if (event.pointerType !== 'touch' || this.touchStart) return
    this.touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
    this.touchPosition = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse') {
      this.mousePosition = event.target === this.canvas ? { x: event.clientX, y: event.clientY } : null
    }
    const start = this.touchStart
    if (!start || event.pointerId !== start.id) return
    this.touchPosition = { id: start.id, x: event.clientX, y: event.clientY }
    if (!isReticleTap(event.clientX - start.x, event.clientY - start.y)) start.moved = true
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.touchStart || event.pointerId !== this.touchStart.id) return
    const start = this.touchStart
    this.touchStart = null
    this.touchPosition = null
    // BrowserNavigation captures the touch on #scene-container, changing the
    // event target from canvas to its parent before pointerup on mobile.
    if (start.moved ||
        (event.target !== this.canvas && event.target !== this.canvas.parentElement) ||
        !isReticleTap(event.clientX - start.x, event.clientY - start.y)) return
    // Monitor taps are dispatched to the editor's UV hitboxes, never to a
    // spatial button accidentally aligned with the centre-of-view reticle.
    if (this.getMonitorTarget?.(event.clientX, event.clientY)?.onScreen) return
    if (this.activate()) {
      // A mobile browser may synthesize a click after pointerup: consume it
      // instead of selecting the same action a second time.
      this.suppressSyntheticClickUntil = performance.now() + 500
      event.preventDefault()
    }
  }

  private readonly onPointerCancel = (event: PointerEvent): void => {
    if (event.pointerId === this.touchStart?.id) {
      this.touchStart = null
      this.touchPosition = null
    }
  }

  private readonly onPointerOut = (event: PointerEvent): void => {
    if (event.target === this.canvas && event.pointerType === 'mouse') this.mousePosition = null
  }
  private readonly onPointerLockChange = (): void => {
    this.mousePosition = null
  }

  private readonly onClick = (event: MouseEvent): void => {
    if (this.suppressSyntheticClickUntil > performance.now()) {
      this.suppressSyntheticClickUntil = 0
      if (event.target === this.canvas) event.preventDefault()
      return
    }
    // Desktop gaze selection is only meaningful once the FPS cursor is locked.
    // The first click acquires Pointer Lock via BrowserNavigation.
    if (event.target !== this.canvas || document.pointerLockElement !== this.canvas) return
    if (this.activate()) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  setImmersive(immersive: boolean): void {
    this.immersive = immersive
    this.touchStart = null
    this.touchPosition = null
    this.mousePosition = null
    this.canvas.style.cursor = ''
    this.suppressSyntheticClickUntil = 0
    this.indicator.hidden = this.headset || immersive
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    window.removeEventListener('pointerdown', this.onPointerDown, true)
    window.removeEventListener('pointermove', this.onPointerMove, true)
    window.removeEventListener('pointerup', this.onPointerUp, true)
    window.removeEventListener('pointercancel', this.onPointerCancel, true)
    window.removeEventListener('click', this.onClick, true)
    window.removeEventListener('pointerout', this.onPointerOut, true)
    document.removeEventListener('pointerlockchange', this.onPointerLockChange)
    this.canvas.style.cursor = ''
    this.indicator.hidden = true
  }
}
