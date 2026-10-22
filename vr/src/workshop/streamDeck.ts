import { Box3, Group, MathUtils, Vector3 } from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { streamDeckDeskPoint } from './streamDeckLayout'

export const STREAM_DECK_FBX_PATH = 'vr/public/models/Stream_Deck.fbx'
const STREAM_DECK_URL = `${import.meta.env.BASE_URL}models/Stream_Deck.fbx`

/**
 * Workshop coordinates in metres. The keyboard occupies the centre/front of
 * the oak desk: the Stream Deck sits to its left and faces slightly inward.
 * Its width is taken from the authored enclosure, not the importer's FBX units.
 */
export const STREAM_DECK_PLACEMENT = {
  width: 0.246,
  yawDegrees: 18,
  clearance: 0.002,
} as const

/**
 * Find the keyboard's actual position in the workshop FBX. Blender exports
 * punctuation as underscores and may split the keyboard into several meshes.
 */
export function keyboardBoundsOnDesk(workshop: Group, deskBounds: Box3): Box3 | null {
  const keyboard = new Box3()
  workshop.updateMatrixWorld(true)
  workshop.traverse(object => {
    const name = object.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replaceAll('_', ' ').toLowerCase()
    if (!/\b(clavier|keyboard)\b/.test(name)) return
    const candidate = new Box3().setFromObject(object)
    if (candidate.isEmpty() ||
      candidate.min.x < deskBounds.min.x - 0.10 ||
      candidate.max.x > deskBounds.max.x + 0.10 ||
      candidate.min.z < deskBounds.min.z - 0.10 ||
      candidate.max.z > deskBounds.max.z + 0.10 ||
      candidate.min.y < deskBounds.max.y - 0.30 ||
      candidate.max.y > deskBounds.max.y + 0.25) return
    keyboard.union(candidate)
  })
  const size = keyboard.getSize(new Vector3())
  // Reject room-sized parents or single-key fragments; keep the manual fallback.
  return size.x >= 0.20 && size.x <= 1.20 && size.z <= 0.65 ? keyboard : null
}

/** Scale to real-world dimensions and rest the lowest foot on the desk surface. */
export function placeStreamDeck(model: Group, deskBounds: Box3, keyboardBounds: Box3 | null = null): void {
  model.updateMatrixWorld(true)
  const width = new Box3().setFromObject(model).getSize(new Vector3()).x
  if (!Number.isFinite(width) || width <= 0) {
    throw new Error('La géométrie du Stream Deck FBX est vide ou invalide.')
  }

  // Blender's FBX may carry a 100x parent transform. Normalize from the
  // measured visible assembly to avoid importing a giant desktop accessory.
  model.scale.setScalar(STREAM_DECK_PLACEMENT.width / width)
  // Positive yaw turns the left-hand device toward the keyboard (room centre).
  model.rotation.y = MathUtils.degToRad(STREAM_DECK_PLACEMENT.yawDegrees)
  model.updateMatrixWorld(true)

  const bounds = new Box3().setFromObject(model)
  const centre = bounds.getCenter(new Vector3())
  const size = bounds.getSize(new Vector3())
  const position = streamDeckDeskPoint(deskBounds, { width: size.x, depth: size.z }, keyboardBounds)
  model.position.set(
    position.x - centre.x,
    deskBounds.max.y - bounds.min.y + STREAM_DECK_PLACEMENT.clearance,
    position.z - centre.z,
  )
  model.updateMatrixWorld(true)
}

/**
 * Import ONLY the Stream Deck assembly: the FBX also contains a giant product
 * photo studio floor, lights and camera that must never enter the workshop.
 */
export async function loadStreamDeck(deskBounds: Box3, keyboardBounds: Box3 | null = null): Promise<Group> {
  const imported = await new FBXLoader().loadAsync(STREAM_DECK_URL)
  const assembly = imported.children.find(object =>
    /stream.*deck.*assemblage/i.test(object.name.replaceAll('_', ' ')),
  )
  if (!assembly) throw new Error('Assemblage Stream Deck introuvable dans Stream_Deck.fbx.')

  const deck = new Group()
  deck.name = 'Stream Deck | sur le bureau'
  deck.add(assembly)
  placeStreamDeck(deck, deskBounds, keyboardBounds)
  return deck
}
