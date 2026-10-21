/** Normalise Blender/FBX names: FBXLoader replaces punctuation with underscores. */
function normalizeFbxName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase()
}

/**
 * The original Blender workshop included a FRONT WALL MASK to hide the open
 * side in rendered previews. Unlike the actual exterior walls, its transform
 * is at the centre of the room (z≈0), so it crosses the player's view in VR.
 *
 * Remove only this obsolete opening mask — NEVER other « Mur avant » meshes
 * that may close the room in a newer FBX. Match the name, not the wall index
 * or its colour, so changing the Blender scene does not break the filter.
 */
export function isObsoleteFrontWallMask(name: string): boolean {
  return /^mur avant masque pour la vue ouverte(?: \d+)?$/.test(normalizeFbxName(name))
}

/** Match genuine architectural wall meshes imported from Blender/FBX,
 * excluding small fixtures and the obsolete central preview mask.
 */
export function isArchitecturalWallName(name: string): boolean {
  const normalized = normalizeFbxName(name)
  return /^(mur|wall)(\s|$)/.test(normalized) &&
    !isObsoleteFrontWallMask(name) &&
    !/\b(prises?|interrupteurs?|appliques?|decoration|decor)\b/.test(normalized)
}

/** Select the actual glass pane meshes/materials from the imported FBX.
 * Keep aluminium frames, handles and the load-bearing wall of the bay opaque.
 * Blender identifiers often contain underscores instead of spaces.
 */
export function isWorkshopGlassSurface(
  meshName: string,
  materialNames: readonly string[] = [],
  bounds?: { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } },
): boolean {
  const name = normalizeFbxName(meshName)
  const glazing = /\b(verre|vitre|vitres|vitrage|vitrages|vitree|vitrees|glass|glazing|pane|panes)\b/
  const frame = /\b(cadre|frame|montant|chassis|rail|poignee|handle|aluminium|alu|structure|profil)\b/
  if (isArchitecturalWallName(meshName) || frame.test(name)) return false
  return glazing.test(name) || materialNames.some(material => glazing.test(normalizeFbxName(material))) ||
    (bounds !== undefined && isRightBayGlassPanel(bounds))
}

/** FBX exporters sometimes replace descriptive glass object names with generic
 * mesh IDs. A tall, wide, extremely thin panel at the right-hand bay opening
 * is still a glazing surface; the structural wall and narrow metal profiles
 * cannot satisfy these bounds.
 */
export function isRightBayGlassPanel(bounds: {
  min: { x: number; y: number; z: number }
  max: { x: number; y: number; z: number }
}): boolean {
  const width = bounds.max.x - bounds.min.x
  const height = bounds.max.y - bounds.min.y
  const span = bounds.max.z - bounds.min.z
  const centreX = (bounds.min.x + bounds.max.x) / 2
  return [width, height, span, centreX].every(Number.isFinite) &&
    Math.abs(centreX - 2.2) < 0.46 &&
    width <= 0.065 &&
    height >= 0.45 &&
    span >= 0.3
}
