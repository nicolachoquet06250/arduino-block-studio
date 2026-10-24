/** Coordinates delivered by IWSDK's Three.js pointer events on the hit mesh. */
export type XRSurfacePointerEvent = {
  pointerId?: number
  uv?: { x: number; y: number } | null
  intersection?: { uv?: { x: number; y: number } | null } | null
  intersections?: ReadonlyArray<{ uv?: { x: number; y: number } | null }> | null
  stopPropagation?: () => void
}

/** The ray and poke paths both preserve the intersected mesh's UV coordinates. */
export function xrPointerUv(event: unknown): { x: number; y: number } | null {
  if (!event || typeof event !== 'object') return null
  const pointer = event as XRSurfacePointerEvent
  const uv = pointer.uv ?? pointer.intersection?.uv ?? pointer.intersections?.[0]?.uv
  if (!uv || !Number.isFinite(uv.x) || !Number.isFinite(uv.y)) return null
  return { x: uv.x, y: uv.y }
}

/** A stable fallback also supports runtimes that omit pointerId for a single ray. */
export function xrPointerId(event: unknown): number {
  if (!event || typeof event !== 'object') return 0
  const pointerId = (event as XRSurfacePointerEvent).pointerId
  return typeof pointerId === 'number' && Number.isFinite(pointerId) ? pointerId : 0
}
