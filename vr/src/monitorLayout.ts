/** Coordinate system shared by the curved monitor drawing and its raycast inputs. */
export const MONITOR_WIDTH = 1536
export const MONITOR_HEIGHT = 640
export const EDITOR_WIDTH = 1024
export const DEBUG_WIDTH = MONITOR_WIDTH - EDITOR_WIDTH

export type MonitorPoint = { x: number; y: number }

/** Three.js UV origin is bottom-left, canvas origin is top-left. */
export function monitorPointFromUv(uv: { x: number; y: number }): MonitorPoint {
  return {
    x: Math.max(0, Math.min(MONITOR_WIDTH, uv.x * MONITOR_WIDTH)),
    y: Math.max(0, Math.min(MONITOR_HEIGHT, (1 - uv.y) * MONITOR_HEIGHT)),
  }
}

/** The 2/3–1/3 split does not change with perspective or monitor curvature. */
export function monitorArea(point: MonitorPoint): 'editor' | 'debug' {
  return point.x < EDITOR_WIDTH ? 'editor' : 'debug'
}

export function dropIndex(y: number, rowTop: number, rowHeight: number, count: number): number {
  return Math.min(count, Math.max(0, Math.round((y - rowTop) / rowHeight)))
}
