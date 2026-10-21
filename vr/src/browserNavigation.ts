import { floorCoversPosition } from './floorLayout'
import { CHAIR_LAYOUT } from './workshop/chairMotion'

export const MAX_PITCH = Math.PI / 3 // 60 degrees up or down
const MOUSE_SENSITIVITY = 0.002
const TOUCH_SENSITIVITY = 0.003
const WALK_SPEED = 2.25
// Browser walking uses the actual 3.25 m FBX desk collider, not the much
// wider 3.76 m chair clearance envelope. This leaves walkable side aisles.
export const BROWSER_PLAYER_RADIUS = 0.16
export const BROWSER_DESK = { minX: -1.625, maxX: 1.625, minZ: -2.095, maxZ: -0.745 } as const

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

/** Analog stick in screen pixels; radial dead zone prevents drifting at rest. */
export function joystickAxes(dx: number, dy: number, radius: number): Axis {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(radius) || radius <= 0)
    return { forward: 0, right: 0 }
  const distance = Math.hypot(dx, dy)
  const fraction = Math.min(1, distance / radius)
  const deadZone = 0.08
  if (fraction <= deadZone) return { forward: 0, right: 0 }
  const magnitude = (fraction - deadZone) / (1 - deadZone)
  return { forward: -dy / distance * magnitude, right: dx / distance * magnitude }
}

/** Yaw-only direction: looking up or down never makes forward movement fly. */
export function movementDelta(axis: Axis, yaw: number, seconds: number): PointXZ {
  const length = Math.hypot(axis.forward, axis.right)
  if (!length || !Number.isFinite(seconds) || seconds <= 0) return { x: 0, z: 0 }
  // Normalize only values above 1 (keyboard diagonals / combined inputs).
  // A half-deflected analog stick must move at half speed, not full speed.
  const scale = WALK_SPEED * Math.min(seconds, 0.05) / Math.max(1, length)
  return {
    x: (Math.cos(yaw) * axis.right - Math.sin(yaw) * axis.forward) * scale,
    z: (-Math.sin(yaw) * axis.right - Math.cos(yaw) * axis.forward) * scale,
  }
}

/** Smaller standing-player capsule than the rolling chair; spawn (0,0) is clear. */
export function browserWorkshopCanOccupy(position: PointXZ): boolean {
  const { room } = CHAIR_LAYOUT
  const desk = BROWSER_DESK
  const radius = BROWSER_PLAYER_RADIUS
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
  private readonly joystick: HTMLButtonElement | null
  private readonly keys = new Set<string>()
  private joystickPointerId: number | null = null
  private joystickAxis: Axis = { forward: 0, right: 0 }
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
    private readonly moveSeated?: (axis: Axis, yaw: number, seconds: number) => void,
    private readonly toggleSeat?: () => void,
  ) {
    this.canvas = world.renderer.domElement
    // Capture before IWSDK canvas handlers can consume the same pointer events.
    this.surface = document.getElementById('scene-container') ?? this.canvas.parentElement ?? this.canvas
    this.touchControls = document.getElementById('browser-touch-controls')
    this.joystick = this.touchControls?.querySelector<HTMLButtonElement>('#browser-movement-joystick') ?? null
    this.headset = isHeadsetBrowser(userAgent)
    this.yaw = world.camera.rotation.y
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, world.camera.rotation.x))

    // Intercept capture at window level before the SDK canvas handlers can
    // stop pointer events. The handler itself ignores targets outside scene.
    window.addEventListener('pointerdown', this.lockMouse, true)
    window.addEventListener('click', this.lockMouse, true)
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
    this.joystick?.addEventListener('pointerdown', this.startJoystick)
    this.joystick?.addEventListener('pointermove', this.moveJoystick)
    this.joystick?.addEventListener('pointerup', this.stopJoystick)
    this.joystick?.addEventListener('pointercancel', this.stopJoystick)
    this.joystick?.addEventListener('lostpointercapture', this.stopJoystick)
    // Mobile WebViews can lose capture without redispatching pointerup to
    // the original control. Never leave walking latched after a release.
    // Listen in both phases: capture handles events bubbling from descendants,
    // while a pointerup dispatched directly on window runs at target phase.
    window.addEventListener('pointerup', this.stopJoystick, true)
    window.addEventListener('pointercancel', this.stopJoystick, true)
    window.addEventListener('pointerup', this.stopJoystick)
    window.addEventListener('pointercancel', this.stopJoystick)
    this.updateTouchControls()
    this.frame = window.requestAnimationFrame(this.update)
  }

  setImmersive(immersive: boolean): void {
    this.immersive = immersive
    this.clearKeys()
    this.touchLookId = null
    this.resetJoystick()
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
    if (!(event.target instanceof Node) || !this.surface.contains(event.target)) return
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
    if (key === 'e' && !event.repeat && this.getScene() === 'workshop') {
      event.preventDefault()
      this.toggleSeat?.()
      return
    }
    if (!['w', 'z', 's', 'q', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) return
    event.preventDefault()
    this.keys.add(key)
  }

  private readonly keyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase())
  }

  private resetJoystick(): void {
    this.joystickPointerId = null
    this.joystickAxis = { forward: 0, right: 0 }
    this.joystick?.style.setProperty('--joystick-x', '0px')
    this.joystick?.style.setProperty('--joystick-y', '0px')
  }

  private readonly clearKeys = (): void => {
    this.keys.clear()
    this.resetJoystick()
  }

  private readonly startJoystick = (event: PointerEvent): void => {
    if (this.headset || this.immersive || this.joystickPointerId !== null || event.button > 0) return
    event.preventDefault()
    this.joystickPointerId = event.pointerId
    this.moveJoystick(event)
    try { this.joystick?.setPointerCapture(event.pointerId) } catch { /* synthetic touch or older browser */ }
  }

  private readonly moveJoystick = (event: PointerEvent): void => {
    if (event.pointerId !== this.joystickPointerId || !this.joystick) return
    event.preventDefault()
    const rect = this.joystick.getBoundingClientRect()
    const radius = Math.min(rect.width, rect.height) / 2
    this.joystickAxis = joystickAxes(
      event.clientX - (rect.left + rect.width / 2),
      event.clientY - (rect.top + rect.height / 2),
      radius,
    )
    // Visually cap the knob inside the circular track, matching analog output.
    const travel = radius * 0.62
    this.joystick.style.setProperty('--joystick-x', `${(this.joystickAxis.right * travel).toFixed(1)}px`)
    this.joystick.style.setProperty('--joystick-y', `${(-this.joystickAxis.forward * travel).toFixed(1)}px`)
  }

  private readonly stopJoystick = (event: PointerEvent): void => {
    if (event.pointerId === this.joystickPointerId) this.resetJoystick()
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
      const keyboard = movementAxes(this.keys)
      const axis = {
        forward: keyboard.forward + this.joystickAxis.forward,
        right: keyboard.right + this.joystickAxis.right,
      }
      if (this.isSeated()) {
        this.moveSeated?.(axis, this.yaw, seconds)
      } else {
        const delta = movementDelta(axis, this.yaw, seconds)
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
    window.removeEventListener('pointerdown', this.lockMouse, true)
    window.removeEventListener('click', this.lockMouse, true)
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
    this.joystick?.removeEventListener('pointerdown', this.startJoystick)
    this.joystick?.removeEventListener('pointermove', this.moveJoystick)
    this.joystick?.removeEventListener('pointerup', this.stopJoystick)
    this.joystick?.removeEventListener('pointercancel', this.stopJoystick)
    this.joystick?.removeEventListener('lostpointercapture', this.stopJoystick)
    window.removeEventListener('pointerup', this.stopJoystick, true)
    window.removeEventListener('pointercancel', this.stopJoystick, true)
    window.removeEventListener('pointerup', this.stopJoystick)
    window.removeEventListener('pointercancel', this.stopJoystick)
    if (this.touchControls) this.touchControls.hidden = true
    this.clearKeys()
  }
}
