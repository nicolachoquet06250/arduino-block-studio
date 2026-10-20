/**
 * Shared floor layout in metres (IWSDK scene units).
 *
 * The player's tracked-space origin is at y = 0 and the default camera is at
 * eye height (1.6 m). Keep the top face of the floor exactly at y = 0.
 */
export const VR_FLOOR = Object.freeze({
  width: 24,
  depth: 24,
  thickness: 0.3,
  surfaceY: 0,
  gridDivisions: 24,
})

/** BoxGeometry is centred on its transform, not anchored by its top face. */
export function floorCentreY(): number {
  return VR_FLOOR.surfaceY - VR_FLOOR.thickness / 2
}

/** Ensure the initial player position is safely inside the walkable area. */
export function floorCoversPosition(x: number, z: number, margin = 0.5): boolean {
  return Number.isFinite(x) && Number.isFinite(z) &&
    margin >= 0 && margin < VR_FLOOR.width / 2 && margin < VR_FLOOR.depth / 2 &&
    Math.abs(x) <= VR_FLOOR.width / 2 - margin &&
    Math.abs(z) <= VR_FLOOR.depth / 2 - margin
}
