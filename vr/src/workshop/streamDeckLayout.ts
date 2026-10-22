/**
 * Horizontal desk layout in metres. Calculated separately from Three.js so the
 * PC alignment can be regression-tested without initializing WebGL or IWSDK.
 */
export type DeskFootprint = {
  min: { x: number; z: number }
  max: { x: number; z: number }
}

export type StreamDeckFootprint = { width: number; depth: number }
export type StreamDeckPoint = { x: number; z: number }

const EDGE_MARGIN = 0.035
const KEYBOARD_GAP = 0.055

function clampToDesk(value: number, start: number, end: number): number {
  // If the desk is narrower than the accessory, centre it instead of returning
  // an invalid position or putting it off the edge.
  if (start > end) return (start + end) / 2
  return Math.min(Math.max(value, start), end)
}

/**
 * Both devices share the keyboard's world-space Z row on the desk.
 * The Stream Deck's rotated bounding box remains to the LEFT of the keyboard.
 */
export function streamDeckDeskPoint(
  desk: DeskFootprint,
  device: StreamDeckFootprint,
  keyboard?: DeskFootprint | null,
): StreamDeckPoint {
  const centreX = (desk.min.x + desk.max.x) / 2
  const deskWidth = desk.max.x - desk.min.x
  const x = keyboard
    ? keyboard.min.x - KEYBOARD_GAP - device.width / 2
    : centreX - deskWidth * 0.24 // fallback when the FBX has no named keyboard
  const z = keyboard
    ? (keyboard.min.z + keyboard.max.z) / 2
    : desk.max.z - (desk.max.z - desk.min.z) * 0.23
  return {
    x: clampToDesk(x, desk.min.x + EDGE_MARGIN + device.width / 2,
      desk.max.x - EDGE_MARGIN - device.width / 2),
    z: clampToDesk(z, desk.min.z + EDGE_MARGIN + device.depth / 2,
      desk.max.z - EDGE_MARGIN - device.depth / 2),
  }
}
