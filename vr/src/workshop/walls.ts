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

/** Glass panes of the exterior bay window, never the metal/wood frames. */
export function isBayWindowGlassName(name: string): boolean {
  const normalized = normalizeFbxName(name)
  return /\b(vitre|vitres|vitrage|glass|glazing)\b/.test(normalized) &&
    !/\b(cadre|montant|chassis|frame|poignee|handle)\b/.test(normalized)
}
