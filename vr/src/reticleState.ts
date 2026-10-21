/** Reach in metres for browser gaze-based interactions with spatial buttons and the chair. */
export const RETICLE_REACH_METERS = 3.2

export type ReticleState = 'idle' | 'out-of-range' | 'ready'

/** Only a hit on a selectable mesh within arm's virtual reach is actionable. */
export function reticleState(hitDistance: number | null, maxReach = RETICLE_REACH_METERS): ReticleState {
  if (hitDistance === null || !Number.isFinite(hitDistance) || hitDistance < 0) return 'idle'
  return hitDistance <= maxReach ? 'ready' : 'out-of-range'
}

/** A short mobile tap selects; dragging to look around never does. */
export function isReticleTap(dx: number, dy: number, threshold = 12): boolean {
  return Number.isFinite(dx) && Number.isFinite(dy) && Math.hypot(dx, dy) <= threshold
}
