import { Box3, Group, MathUtils, Vector3 } from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'

export const STREAM_DECK_FBX_PATH = 'vr/public/models/Stream_Deck.fbx'
const STREAM_DECK_URL = `${import.meta.env.BASE_URL}models/Stream_Deck.fbx`

/**
 * Workshop coordinates in metres. The keyboard occupies the centre/front of
 * the oak desk: the Stream Deck sits to its left and faces slightly inward.
 * Its width is taken from the authored enclosure, not the importer's FBX units.
 */
export const STREAM_DECK_PLACEMENT = {
  x: -0.78,
  z: -1.03,
  width: 0.246,
  yawDegrees: 18,
  clearance: 0.002,
} as const

/** Scale to real-world dimensions and rest the lowest foot on the desk surface. */
export function placeStreamDeck(model: Group, deskBounds: Box3): void {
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
  model.position.set(
    STREAM_DECK_PLACEMENT.x - centre.x,
    deskBounds.max.y - bounds.min.y + STREAM_DECK_PLACEMENT.clearance,
    STREAM_DECK_PLACEMENT.z - centre.z,
  )
  model.updateMatrixWorld(true)
}

/**
 * Import ONLY the Stream Deck assembly: the FBX also contains a giant product
 * photo studio floor, lights and camera that must never enter the workshop.
 */
export async function loadStreamDeck(deskBounds: Box3): Promise<Group> {
  const imported = await new FBXLoader().loadAsync(STREAM_DECK_URL)
  const assembly = imported.children.find(object =>
    /stream.*deck.*assemblage/i.test(object.name.replaceAll('_', ' ')),
  )
  if (!assembly) throw new Error('Assemblage Stream Deck introuvable dans Stream_Deck.fbx.')

  const deck = new Group()
  deck.name = 'Stream Deck | sur le bureau'
  deck.add(assembly)
  placeStreamDeck(deck, deskBounds)
  return deck
}
