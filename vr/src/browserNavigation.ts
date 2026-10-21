import { floorCoversPosition } from './floorLayout'
import { CHAIR_LAYOUT } from './workshop/chairMotion'

export const MAX_PITCH = Math.PI / 3 // 60 degrees up or down
const MOUSE_SENSITIVITY = 0.002
const TOUCH_SENSITIVITY = 0.003
const WALK_SPEED = 2.25

type Scene = 'home' | 'workshop'
type Axis = { forward: number; right: number }
type PointXZ = { x: number; z: number }

/** Structural IWSDK camera/player surface: shared 2D tests do not install @iwsdk/core. */
type BrowserWorld = {
  renderer: { domElement: HTMLCanvasElement }
  camera: {
    rotation: { x: number; y: number; set(x: number, y: number, z: number, order: 'YXZ'): unknown }
    position: { x: number; z: number }
  }
  player: { position: { x: number; z: number } }
}

export function isHeadsetBrowser(agent: string): boolean {
  return /OculusBrowser|Meta Quest|Quest(?:\s|\d|\/)|PicoBrowser|PICO|Vive Focus/i.test(agent)
}

/** Standard WASD, French ZQSD / ZQWS, and arrow keys use semantic event.key. */
export function movementAxes(keys: ReadonlySet<string>): Axis {
  const held = (...codes: string[]) => codes.some(code => keys.has(code))
  return {
    forward: Number(held('w', 'z', 'arrowup')) - Number(held('s', 'arrowdown')),
    right: Number(held('d', 'arrowright')) - Number(held('a', 'q', 'arrowleft')),
  }
}

export function lookAngles(yaw: number, pitch: number, dx: number, dy: number, sensitivity = MOUSE_SENSITIVITY) {
  return {
    yaw: yaw - dx * sensitivity, // intentionally unbounded: full 360° turns
    pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch - dy * sensitivity)),
  }
}

/** Yaw-only direction: looking up or down never makes forward movement fly. */
export function movementDelta(axis: Axis, yaw: number, seconds: number): PointXZ {
  const length = Math.hypot(axis.forward, axis.right)
  if (!length || !Number.isFinite(seconds) || seconds <= 0) return { x: 0, z: 0 }
  const scale = WALK_SPEED * Math.min(seconds, 0.05) / length
  return {
    x: (Math.cos(yaw) * axis.right - Math.sin(yaw) * axis.forward) * scale,
    z: (-Math.sin(yaw) * axis.right - Math.cos(yaw) * axis.forward) * scale,
  }
}

/** Smaller standing-player capsule than the rolling chair; spawn (0,0) is clear. */
export function browserWorkshopCanOccupy(position: PointXZ): boolean {
  const { room, desk } = CHAIR_LAYOUT
  const radius = 0.18
  return Number.isFinite(position.x) && Number.isFinite(position.z) &&
    position.x >= room.minX + radius && position.x <= room.maxX - radius &&
    position.z >= room.minZ + radius && position.z <= room.maxZ - radius &&
    !(position.x > desk.minX - radius && position.x < desk.maxX + radius &&
      position.z > desk.minZ - radius && position.z < desk.maxZ + radius)
}

export function slideOnObstacles(current: PointXZ, delta: PointXZ, canOccupy: (point: PointXZ) => boolean): PointXZ {
  const next = { x: current.x + delta.x, z: current.z + delta.z }
  if (canOccupy(next)) return next
  const alongX = { x: next.x, z: current.z }
  if (canOccupy(alongX)) return alongX
  const alongZ = { x: current.x, z: next.z }
  if (canOccupy(alongZ)) return alongZ
  return current
}

export class BrowserNavigation {
  private readonly canvas: HTMLCanvasElement
  private readonly surface: HTMLElement
  private readonly touchControls: HTMLElement | null
  private readonly keys = new Set<string>()
  private readonly touchDirections = new Map<number, string>()
  private readonly touchButtons: HTMLButtonElement[]
  private yaw: number
  private pitch: number
  private immersive = false
  private readonly headset: boolean
  private touchLookId: number | null = null
  private lastTouchX = 0
  private lastTouchY = 0
  private frame = 0
  private lastFrame = 0
  private disposed = false
  private blockRelockUntilNextPress = false
  private lastUnlockAt = -Infinity
  private lastPointerLockState = false

  constructor(
    private readonly world: BrowserWorld,
    private readonly getScene: () => Scene,
    private readonly isSeated: () => boolean,
    userAgent = navigator.userAgent,
    private readonly moveRig?: (x: number, z: number) => void,
  ) {
    this.canvas = world.renderer.domElement
    // Capture before IWSDK canvas handlers can consume the same pointer events.
    this.surface = document.getElementById('scene-container') ?? this.canvas.parentElement ?? this.canvas
    this.touchControls = document.getElementById('browser-touch-controls')
    this.touchButtons = Array.from(this.touchControls?.querySelectorAll<HTMLButtonElement>('[data-move]') ?? [])
    this.headset = isHeadsetBrowser(userAgent)
    this.yaw = world.camera.rotation.y
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, world.camera.rotation.x))

    this.surface.addEventListener('pointerdown', this.lockMouse, true)
    this.surface.addEventListener('click', this.lockMouse, true)
    document.addEventListener('pointerlockchange', this.pointerLockChanged)
    this.surface.addEventListener('pointerdown', this.startTouchLook, true)
    this.surface.addEventListener('pointermove', this.moveTouchLook, true)
    this.surface.addEventListener('pointerup', this.stopTouchLook, true)
    this.surface.addEventListener('pointercancel', this.stopTouchLook, true)
    document.addEventListener('mousemove', this.moveMouse)
    window.addEventListener('keydown', this.keyDown, true)
    window.addEventListener('keyup', this.keyUp, true)
    window.addEventListener('blur', this.clearKeys)
    document.addEventListener('visibilitychange', this.clearKeys)
    for (const button of this.touchButtons) {
      button.addEventListener('pointerdown', this.pressDirection)
      button.addEventListener('pointerup', this.releaseDirection)
      button.addEventListener('pointercancel', this.releaseDirection)
      button.addEventListener('lostpointercapture', this.releaseDirection)
    }
    this.updateTouchControls()
    this.frame = window.requestAnimationFrame(this.update)
  }

  setImmersive(immersive: boolean): void {
    this.immersive = immersive
    this.clearKeys()
    this.touchLookId = null
    if (immersive && document.pointerLockElement === this.canvas) document.exitPointerLock?.()
    this.updateTouchControls()
  }

  private updateTouchControls(): void {
    if (!this.touchControls) return
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? navigator.maxTouchPoints > 0
    this.touchControls.hidden = this.immersive || this.headset || !coarse
  }

  private readonly pointerLockChanged = (): void => {
    const locked = document.pointerLockElement === this.canvas
    if (this.lastPointerLockState && !locked) {
      // Ignore a synthetic click immediately following an unlock, but do not
      // permanently prevent intentional clicks if pointerdown was intercepted.
      this.lastUnlockAt = performance.now()
      this.blockRelockUntilNextPress = true
    }
    this.lastPointerLockState = locked
  }

  private readonly lockMouse = (event: Event): void => {
    // IWSDK may intercept/cancel the eventual click while handling pointer
    // targets. Acquire Pointer Lock immediately on the trusted mouse down.
    // Touch pointer-down stays available to start the mobile look gesture.
    if (event.type === 'pointerdown') {
      if ((event as PointerEvent).pointerType !== 'mouse' ||
          (event as PointerEvent).button !== 0) return
      // Only a fresh deliberate press re-arms locking after Escape.
      this.blockRelockUntilNextPress = false
    } else if (event.type === 'click') {
      // SDK handlers can swallow mouse pointerdown while still delivering a
      // click. Only suppress clicks directly following an unlock; allow the
      // next deliberate click after that short browser Escape grace period.
      if (this.blockRelockUntilNextPress && performance.now() - this.lastUnlockAt < 450) return
      this.blockRelockUntilNextPress = false
    } else return
    if (this.headset || this.immersive || this.blockRelockUntilNextPress ||
        (window.matchMedia?.('(pointer: coarse)').matches ?? false)) return
    if (document.pointerLockElement === this.canvas) return
    try {
      // requestPointerLock may return void on browsers that predate its Promise API.
      void Promise.resolve(this.canvas.requestPointerLock()).catch(() => {})
    } catch {
      // Pointer lock may be unavailable; never break the scene or XR.
    }
  }

  /** Observable navigation changes for the browser HUD and full-stack tests. */
  private announceMovement(): void {
    this.surface.dispatchEvent(new CustomEvent('vr:navigation', {
      bubbles: true,
      detail: {
        yaw: this.yaw,
        pitch: this.pitch,
        x: this.world.player.position.x,
        z: this.world.player.position.z,
      },
    }))
  }

  private applyLook(dx: number, dy: number, sensitivity: number): void {
    const next = lookAngles(this.yaw, this.pitch, dx, dy, sensitivity)
    this.yaw = next.yaw
    this.pitch = next.pitch
    this.world.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    this.announceMovement()
  }

  private readonly moveMouse = (event: MouseEvent): void => {
    if (this.headset || this.immersive || document.pointerLockElement !== this.canvas) return
    this.applyLook(event.movementX, event.movementY, MOUSE_SENSITIVITY)
  }

  private readonly startTouchLook = (event: PointerEvent): void => {
    if (this.headset || this.immersive || event.pointerType !== 'touch' || this.touchLookId !== null) return
    this.touchLookId = event.pointerId
    this.lastTouchX = event.clientX
    this.lastTouchY = event.clientY
    // Synthetic pointer events and some mobile browsers have no active native
    // pointer yet; camera control must still work without capture support.
    try { this.surface.setPointerCapture?.(event.pointerId) } catch { /* no active pointer */ }
  }

  private readonly moveTouchLook = (event: PointerEvent): void => {
    if (this.headset || this.immersive || event.pointerId !== this.touchLookId) return
    const dx = event.clientX - this.lastTouchX
    const dy = event.clientY - this.lastTouchY
    this.lastTouchX = event.clientX
    this.lastTouchY = event.clientY
    this.applyLook(dx, dy, TOUCH_SENSITIVITY)
    event.preventDefault()
  }

  private readonly stopTouchLook = (event: PointerEvent): void => {
    if (event.pointerId === this.touchLookId) this.touchLookId = null
  }

  private readonly keyDown = (event: KeyboardEvent): void => {
    if (this.headset || this.immersive || event.altKey || event.ctrlKey || event.metaKey ||
        event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement ||
        (event.target instanceof HTMLElement && event.target.isContentEditable)) return
    const key = event.key.toLowerCase()
    if (key === 'escape') {
      this.clearKeys()
      if (document.pointerLockElement === this.canvas) {
        this.blockRelockUntilNextPress = true
        this.lastUnlockAt = performance.now()
        document.exitPointerLock?.()
      }
      return
    }
    if (!['w', 'z', 's', 'q', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) return
    event.preventDefault()
    this.keys.add(key)
  }

  private readonly keyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase())
  }

  private readonly clearKeys = (): void => {
    this.keys.clear()
    this.touchDirections.clear()
  }

  private readonly pressDirection = (event: PointerEvent): void => {
    if (this.headset || this.immersive) return
    event.preventDefault()
    const button = event.currentTarget as HTMLButtonElement
    this.touchDirections.set(event.pointerId, button.dataset.move ?? '')
    try { button.setPointerCapture?.(event.pointerId) } catch { /* no active pointer */ }
  }

  private readonly releaseDirection = (event: PointerEvent): void => {
    this.touchDirections.delete(event.pointerId)
  }

  private readonly update = (timestamp: number): void => {
    if (this.disposed) return
    const seconds = this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0
    this.lastFrame = timestamp
    if (!this.immersive && !this.headset) {
      // The camera belongs to IWSDK's existing player rig, never a second camera.
      this.world.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
      this.world.camera.position.x = 0
      this.world.camera.position.z = 0
      if (!this.isSeated()) {
        const held = new Set(this.keys)
        for (const direction of this.touchDirections.values()) held.add(direction)
        const delta = movementDelta(movementAxes(held), this.yaw, seconds)
        const origin = this.world.player.position
        const canOccupy = this.getScene() === 'workshop'
          ? browserWorkshopCanOccupy
          : (point: PointXZ) => floorCoversPosition(point.x, point.z)
        const next = slideOnObstacles({ x: origin.x, z: origin.z }, delta, canOccupy)
        if (next.x !== origin.x || next.z !== origin.z) {
          // IWSDK LocomotionSystem maintains the player rig and teleports its
          // tracked reference space; assigning player.position directly is
          // overwritten by the SDK on the next frame.
          if (this.moveRig) this.moveRig(next.x, next.z)
          else { origin.x = next.x; origin.z = next.z }
          this.announceMovement()
        }
      }
    }
    this.frame = window.requestAnimationFrame(this.update)
  }

  dispose(): void {
    this.disposed = true
    window.cancelAnimationFrame(this.frame)
    if (document.pointerLockElement === this.canvas) document.exitPointerLock?.()
    this.surface.removeEventListener('pointerdown', this.lockMouse, true)
    this.surface.removeEventListener('click', this.lockMouse, true)
    document.removeEventListener('pointerlockchange', this.pointerLockChanged)
    this.surface.removeEventListener('pointerdown', this.startTouchLook, true)
    this.surface.removeEventListener('pointermove', this.moveTouchLook, true)
    this.surface.removeEventListener('pointerup', this.stopTouchLook, true)
    this.surface.removeEventListener('pointercancel', this.stopTouchLook, true)
    document.removeEventListener('mousemove', this.moveMouse)
    window.removeEventListener('keydown', this.keyDown, true)
    window.removeEventListener('keyup', this.keyUp, true)
    window.removeEventListener('blur', this.clearKeys)
    document.removeEventListener('visibilitychange', this.clearKeys)
    for (const button of this.touchButtons) {
      button.removeEventListener('pointerdown', this.pressDirection)
      button.removeEventListener('pointerup', this.releaseDirection)
      button.removeEventListener('pointercancel', this.releaseDirection)
      button.removeEventListener('lostpointercapture', this.releaseDirection)
    }
    if (this.touchControls) this.touchControls.hidden = true
    this.clearKeys()
  }
}
