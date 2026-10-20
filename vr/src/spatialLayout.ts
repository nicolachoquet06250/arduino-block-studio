/**
 * Physical layout for the immersive UI. Legacy editor coordinates are mapped
 * into a compact, eye-level work area without changing block-editor actions.
 *
 * Dimensions are metres (IWSDK world units). This transform deliberately
 * preserves aspect ratios: text planes and hitboxes use the same scale.
 */
export type SpatialScene = 'home' | 'workshop'

export const SPATIAL_LAYOUT = {
  home: { scale: 0.69, distance: 1.72, eyeLine: 1.53, localEyeLine: 0.92, referenceZ: -1.96 },
  workshop: { scale: 0.72, distance: 1.94, eyeLine: 1.46, localEyeLine: 0.76, referenceZ: -1.96 },
} as const

export function layoutPosition(scene: SpatialScene, x: number, y: number, z: number) {
  const layout = SPATIAL_LAYOUT[scene]
  return {
    x: x * layout.scale,
    y: layout.eyeLine + (y - layout.localEyeLine) * layout.scale,
    z: -layout.distance + (z - layout.referenceZ) * layout.scale,
  }
}

export function layoutSize(scene: SpatialScene, width: number, height: number) {
  const { scale } = SPATIAL_LAYOUT[scene]
  return { width: width * scale, height: height * scale }
}
