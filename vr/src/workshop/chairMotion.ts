/** Position and mobility constraints derived from Atelier_Electronique.fbx (centimetres -> metres).
 * Only horizontal movement is permitted while seated: no free flight or wall clipping.
 */
export const CHAIR_LAYOUT = {
  spawn: { x: 0.454333, z: 0.209889 },
  room: { minX: -2.20, maxX: 2.20, minZ: -2.20, maxZ: 2.24 },
  // Desk spans approximately x +/- 1.625 and z -2.17..-0.67; leave room for chair wheels.
  desk: { minX: -1.88, maxX: 1.88, minZ: -2.23, maxZ: -0.31 },
  radius: 0.34,
  speed: 1.05,
  deadzone: 0.17,
  standThreshold: -0.80,
  neutralThreshold: 0.28,
} as const

export type Stick2D = Readonly<{ x: number; y: number }>
export type PointXZ = Readonly<{ x: number; z: number }>

export type ChairMotionState = {
  readonly seated: boolean
  readonly x: number
  readonly z: number
  /** Only a *new* left-stick forward impulse stands the player up. */
  readonly leftArmed: boolean
}

export function initialChairState(): ChairMotionState {
  return { seated: false, ...CHAIR_LAYOUT.spawn, leftArmed: false }
}

export function sitOnChair(state: ChairMotionState): ChairMotionState {
  return { ...state, seated: true, leftArmed: false }
}

export function standFromChair(state: ChairMotionState): ChairMotionState {
  return { ...state, seated: false, leftArmed: false }
}

/** Desktop/mobile keep their existing movement controls while seated.
 * Accept a browser navigation destination only if the whole chair fits there.
 * The state remains authoritative for the chair's mesh and the player rig.
 */
export function moveBrowserChair(state: ChairMotionState, next: PointXZ): ChairMotionState {
  if (!state.seated || !chairCanOccupy(next)) return state
  if (state.x === next.x && state.z === next.z) return state
  return { ...state, x: next.x, z: next.z }
}

function axis(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) < CHAIR_LAYOUT.deadzone) return 0
  return Math.sign(value) * (Math.abs(value) - CHAIR_LAYOUT.deadzone) /
    (1 - CHAIR_LAYOUT.deadzone)
}

export function chairCanOccupy(position: PointXZ): boolean {
  const { room, desk, radius } = CHAIR_LAYOUT
  return Number.isFinite(position.x) && Number.isFinite(position.z) &&
    position.x >= room.minX + radius && position.x <= room.maxX - radius &&
    position.z >= room.minZ + radius && position.z <= room.maxZ - radius &&
    !(position.x > desk.minX - radius &&
      position.x < desk.maxX + radius &&
      position.z > desk.minZ - radius &&
      position.z < desk.maxZ + radius)
}

/** The chair travels with the player in the direction they are facing.
 * Right stick: x strafe, y forward/back. Left stick forward: stand, edge triggered.
 * If we would hit the desk or wall, slide along the free axis instead.
 */
export function advanceChair(
  current: ChairMotionState,
  rightStick: Stick2D,
  leftStick: Stick2D,
  forward: PointXZ,
  deltaSeconds: number,
): ChairMotionState {
  if (!current.seated) return current

  const leftForward = leftStick.y <= CHAIR_LAYOUT.standThreshold
  if (current.leftArmed && leftForward) return standFromChair(current)
  const leftArmed = !leftForward &&
    (current.leftArmed || Math.abs(leftStick.y) < CHAIR_LAYOUT.neutralThreshold)

  const rightX = axis(rightStick.x)
  const rightY = axis(rightStick.y)
  const magnitude = Math.hypot(rightX, rightY)
  if (magnitude === 0 || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return { ...current, leftArmed }
  }

  // Camera forward is projected into the horizontal XZ plane.
  const size = Math.hypot(forward.x, forward.z)
  const fX = size > 0.0001 ? forward.x / size : 0
  const fZ = size > 0.0001 ? forward.z / size : -1
  const rX = -fZ
  const rZ = fX
  const strength = Math.min(1, magnitude)
  const seconds = Math.min(deltaSeconds, 0.08)
  const dx = (rX * rightX - fX * rightY) / magnitude * strength * CHAIR_LAYOUT.speed * seconds
  const dz = (rZ * rightX - fZ * rightY) / magnitude * strength * CHAIR_LAYOUT.speed * seconds

  const candidate = { x: current.x + dx, z: current.z + dz }
  if (chairCanOccupy(candidate)) return { ...current, ...candidate, leftArmed }
  if (chairCanOccupy({ x: candidate.x, z: current.z }))
    return { ...current, x: candidate.x, leftArmed }
  if (chairCanOccupy({ x: current.x, z: candidate.z }))
    return { ...current, z: candidate.z, leftArmed }
  return { ...current, leftArmed }
}
