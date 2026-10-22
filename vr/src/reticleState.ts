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

/** Hit classification supplied by the interactive curved monitor, only while its editor is shown. */
export interface MonitorPointerTarget {
  onScreen: boolean
  interactive: boolean
  focusable: boolean
}
export type ReticleInteraction = 'none' | 'click' | 'focus'
export interface ReticleVisualState {
  surface: 'scene' | 'monitor'
  state: ReticleState
  interaction: ReticleInteraction
}

/** A blank monitor is never a click target; only its actual input zones animate. */
export function reticleVisualState(
  monitor: MonitorPointerTarget | null,
  spatialHitDistance: number | null,
): ReticleVisualState {
  if (!monitor?.onScreen) {
    return { surface: 'scene', state: reticleState(spatialHitDistance), interaction: 'none' }
  }
  const interaction: ReticleInteraction = monitor.focusable ? 'focus' : monitor.interactive ? 'click' : 'none'
  return {
    surface: 'monitor',
    state: interaction === 'none' ? 'idle' : 'ready',
    interaction,
  }
}
