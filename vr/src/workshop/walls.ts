/** Match architectural wall meshes imported from Blender/FBX.
 * FBXLoader replaces some punctuation with underscores, so normalize names
 * before distinguishing structural walls from sockets and decorations.
 */
export function isArchitecturalWallName(name: string): boolean {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .toLowerCase()

  return /^(mur|wall)(\s|$)/.test(normalized) &&
    !/\b(prises?|interrupteurs?|appliques?|decoration|decor)\b/.test(normalized)
}
