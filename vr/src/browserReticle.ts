import { Camera, Mesh, Raycaster, Vector2 } from 'three'
import { isReticleTap, reticleState, type ReticleState } from './reticleState'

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
  private touchStart: { id: number; x: number; y: number } | null = null
  private suppressSyntheticClick = false
  private current: Target | null = null

  constructor(
    private readonly camera: Camera,
    private readonly canvas: HTMLCanvasElement,
    private readonly indicator: HTMLElement,
    private readonly getTargets: () => readonly Mesh[],
    private readonly headset: boolean,
  ) {
    window.addEventListener('pointerdown', this.onPointerDown, true)
    window.addEventListener('pointerup', this.onPointerUp, true)
    window.addEventListener('pointercancel', this.onPointerCancel, true)
    window.addEventListener('click', this.onClick, true)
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
      for (let object = mesh as Mesh | null; object; object = object.parent as Mesh | null) {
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
    this.current = hidden ? null : this.findTarget()
    const state: ReticleState = reticleState(this.current?.distance ?? null)
    if (this.indicator.dataset.state !== state) this.indicator.dataset.state = state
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
    if (event.pointerType !== 'touch' || event.target !== this.canvas || this.touchStart) return
    this.touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.touchStart || event.pointerId !== this.touchStart.id) return
    const start = this.touchStart
    this.touchStart = null
    if (event.target !== this.canvas ||
        !isReticleTap(event.clientX - start.x, event.clientY - start.y)) return
    if (this.activate()) {
      // A mobile browser may synthesize a click after pointerup: consume it
      // instead of selecting the same action a second time.
      this.suppressSyntheticClick = true
      event.preventDefault()
    }
  }

  private readonly onPointerCancel = (event: PointerEvent): void => {
    if (event.pointerId === this.touchStart?.id) this.touchStart = null
  }

  private readonly onClick = (event: MouseEvent): void => {
    if (this.suppressSyntheticClick) {
      this.suppressSyntheticClick = false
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
    this.suppressSyntheticClick = false
    this.indicator.hidden = this.headset || immersive
  }

  dispose(): void {
    this.disposed = true
    cancelAnimationFrame(this.frame)
    window.removeEventListener('pointerdown', this.onPointerDown, true)
    window.removeEventListener('pointerup', this.onPointerUp, true)
    window.removeEventListener('pointercancel', this.onPointerCancel, true)
    window.removeEventListener('click', this.onClick, true)
    this.indicator.hidden = true
  }
}
