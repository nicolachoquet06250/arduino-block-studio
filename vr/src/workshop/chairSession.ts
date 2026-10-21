import { InputComponent, LocomotionSystem, Vector3, type World } from '@iwsdk/core'
import {
  advanceChair, CHAIR_LAYOUT, initialChairState, moveBrowserChair, sitOnChair, standFromChair,
  type ChairMotionState, type Stick2D,
} from './chairMotion'
import type { LoadedWorkshop } from './loadWorkshop'

const IDLE: Stick2D = { x: 0, y: 0 }
const forward = new Vector3()
const head = new Vector3()

/** Controller locomotion while seated. Uses the existing IWSDK XR rig; no
 * duplicate camera is created. The player's physical tracked head/hands remain
 * first-class, including while hand tracking is active.
 */
export class ChairSession {
  private chairMotion: ChairMotionState = initialChairState()
  private workshop: LoadedWorkshop | undefined
  private locomotionSettings?: {
    slidingSpeed: number
    turningAngle: number
    turningSpeed: number
    enableJumping: boolean
  }
  private readonly stopXRFrame: () => void

  constructor(
    private readonly world: World,
    private readonly onChange: (message: string) => void,
    private readonly browserMode = false,
  ) {
    this.stopXRFrame = world.onXRFrame((_frame, delta) => this.update(delta))
  }

  get isSeated(): boolean { return this.chairMotion.seated }

  bindWorkshop(workshop: LoadedWorkshop): void {
    this.workshop = workshop
    this.chairMotion = { ...initialChairState(), x: workshop.chair.position.x, z: workshop.chair.position.z }
  }

  sit(): void {
    const workshop = this.workshop
    if (!workshop || this.chairMotion.seated) return
    this.chairMotion = sitOnChair(this.chairMotion)
    const locomotion = this.world.getSystem(LocomotionSystem)
    if (locomotion) {
      this.locomotionSettings = {
        slidingSpeed: locomotion.config.slidingSpeed.value,
        turningAngle: locomotion.config.turningAngle.value,
        turningSpeed: locomotion.config.turningSpeed.value,
        enableJumping: locomotion.config.enableJumping.value,
      }
      // The stock left/right stick actions must not slide or rotate the player
      // while our own chair controller is consuming them.
      locomotion.config.slidingSpeed.value = 0
      locomotion.config.turningAngle.value = 0
      locomotion.config.turningSpeed.value = 0
      locomotion.config.enableJumping.value = false
    }
    this.placePlayer()
    // Desktop/mobile have no XR frame callbacks to lower the seated viewpoint.
    if (this.browserMode) this.world.player.position.y = -0.4
    this.onChange(this.browserMode
      ? 'Assis : ZQSD / WASD / flèches ou joystick tactile pour déplacer la chaise.'
      : 'Assis : joystick droit = déplacer la chaise ; joystick gauche vers l’avant = se lever.')
  }

  /** BrowserNavigation retains its exact standing keyboard and touch axes.
   * Move the real chair and the existing IWSDK rig as one, with chair-sized
   * obstacle clearance; XR controller locomotion keeps its separate path.
   */
  moveBrowserSeated(x: number, z: number): void {
    if (!this.browserMode || !this.workshop || !this.chairMotion.seated) return
    const next = moveBrowserChair(this.chairMotion, { x, z })
    if (next === this.chairMotion) return
    this.chairMotion = next
    this.workshop.chair.position.set(next.x, this.workshop.chair.position.y, next.z)
    this.workshop.chair.updateMatrixWorld(true)
    this.placePlayer()
    // placePlayer() teleports through the stock locomotion system; restore
    // the browser's lowered eye height after every successful movement.
    this.world.player.position.y = -0.4
  }

  stand(): void {
    if (!this.chairMotion.seated) return
    this.chairMotion = standFromChair(this.chairMotion)
    this.world.player.position.y = 0
    const locomotion = this.world.getSystem(LocomotionSystem)
    // Stand just behind the rolling chair so the player cannot intersect the desk.
    const destination = new Vector3(
      this.chairMotion.x,
      0,
      Math.min(CHAIR_LAYOUT.room.maxZ - 0.25, this.chairMotion.z + 0.43),
    )
    if (locomotion) locomotion.setPlayerPosition(destination)
    else this.world.player.position.copy(destination)
    this.restoreLocomotion()
    this.onChange('Debout : locomotion normale rétablie.')
  }

  /** Called before switching to the project lobby; leaves no speed/turn overrides. */
  leaveWorkshop(): void {
    if (this.chairMotion.seated) this.stand()
    this.workshop?.setVisible(false)
    this.workshop = undefined
  }

  private restoreLocomotion(): void {
    const settings = this.locomotionSettings
    this.locomotionSettings = undefined
    const locomotion = this.world.getSystem(LocomotionSystem)
    if (!settings || !locomotion) return
    locomotion.config.slidingSpeed.value = settings.slidingSpeed
    locomotion.config.turningAngle.value = settings.turningAngle
    locomotion.config.turningSpeed.value = settings.turningSpeed
    locomotion.config.enableJumping.value = settings.enableJumping
  }

  private placePlayer(): void {
    const { x, z } = this.chairMotion
    const next = new Vector3(x, 0, z)
    const locomotion = this.world.getSystem(LocomotionSystem)
    if (locomotion) locomotion.setPlayerPosition(next)
    else this.world.player.position.copy(next)
  }

  private update(delta: number): void {
    const workshop = this.workshop
    if (!workshop || !this.chairMotion.seated || this.browserMode) return

    const right = this.world.input.xr.isPrimary('controller', 'right')
      ? (this.world.input.xr.gamepads.right?.getAxesValues(InputComponent.Thumbstick) ?? IDLE)
      : IDLE
    const left = this.world.input.xr.isPrimary('controller', 'left')
      ? (this.world.input.xr.gamepads.left?.getAxesValues(InputComponent.Thumbstick) ?? IDLE)
      : IDLE

    this.world.camera.getWorldDirection(forward)
    const updated = advanceChair(this.chairMotion, right, left,
      { x: forward.x, z: forward.z }, delta)

    if (!updated.seated) {
      this.stand()
      return
    }
    if (updated.x !== this.chairMotion.x || updated.z !== this.chairMotion.z) {
      workshop.chair.position.set(updated.x, workshop.chair.position.y, updated.z)
      workshop.chair.updateMatrixWorld(true)
      this.chairMotion = updated
      this.placePlayer()
    } else this.chairMotion = updated

    // Recalibrate visual eye height, but never fake controller poses or move
    // the real tracking origin. Locomotion updates before this XR callback.
    // A physically seated person keeps their natural HMD height; a standing
    // person who selected Sit sees the virtual viewpoint lowered to ~1.2 m.
    const trackedHeadHeight = this.world.camera.getWorldPosition(head).y -
      this.world.player.getWorldPosition(new Vector3()).y
    const verticalOffset = Math.max(-0.65, Math.min(0, 1.20 - trackedHeadHeight))
    this.world.player.position.y = verticalOffset
  }

  dispose(): void {
    this.leaveWorkshop()
    this.stopXRFrame()
    this.restoreLocomotion()
  }
}
