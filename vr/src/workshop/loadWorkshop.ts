import {
  Box3, BoxGeometry, EnvironmentType, Group, LocomotionEnvironment,
  Mesh, MeshBasicMaterial, PokeInteractable,
  RayInteractable, Vector3, type World,
} from '@iwsdk/core'
import { DoubleSide, LoadingManager, MeshStandardMaterial } from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { CHAIR_LAYOUT } from './chairMotion'
import { isArchitecturalWallName, isBayWindowGlassName, isObsoleteFrontWallMask } from './walls'
import { keyboardBoundsOnDesk, loadStreamDeck } from './streamDeck'

const FBX_URL = `${import.meta.env.BASE_URL}models/Atelier_Electronique.fbx`
export const WORKSHOP_FBX_PATH = 'vr/public/models/Atelier_Electronique.fbx'

export type LoadedWorkshop = {
  root: Group
  chair: Group
  chairHitbox: Mesh
  desk: Box3
  deck: Group | null
  setVisible(visible: boolean): void
  dispose(): void
}

/**
 * The Blender FBX is in centimetres (UnitScaleFactor=1); Three.js locomotion is
 * in metres. Its independent chair is extracted after applying the root scale.
 * All imported components keep their real geometry and Blender materials.
 *
 * There is deliberately NO procedural substitute: a missing model must be a
 * visible installation error rather than a fake room silently replacing it.
 */
export async function loadWorkshop(world: World, onChairSelected: () => void): Promise<LoadedWorkshop> {
  // FBXLoader resolves when the scene hierarchy is parsed, but texture
  // decoders may still be loading. Share a Three.js LoadingManager so the
  // splash cannot disappear while FBX materials are incomplete.
  const manager = new LoadingManager()
  const assetsReady = new Promise<void>((resolve, reject) => {
    manager.onLoad = () => resolve()
    manager.onError = url => reject(new Error(`Ressource FBX introuvable : ${url}`))
  })
  const [original] = await Promise.all([
    new FBXLoader(manager).loadAsync(FBX_URL),
    assetsReady,
  ])
  original.name = 'Atelier_Electronique (FBX)'
  original.scale.setScalar(0.01)
  original.updateMatrixWorld(true)

  // Blender originally shipped an optional preview mask across the OPEN front
  // of the room. With the real front wall now included in the FBX, that old
  // mask appears as an enormous grey slab cutting through the interior.
  // Hide ONLY the named preview mask and all its descendants; leave every
  // genuine exterior wall, door and prop untouched.
  original.traverse(object => {
    if (!isObsoleteFrontWallMask(object.name)) return
    object.traverse(part => {
      part.visible = false
      if (part instanceof Mesh) part.raycast = () => {}
    })
  })

  // Preserve translucent glazing and subtle environment highlights without
  // MeshPhysicalMaterial.transmission: its offscreen refraction prepass is
  // costly and incompatible with some WebXR stereo render paths on Quest.
  // A single-pass alpha-blended PBR material works in browser AND headset.
  const glassMaterial = new MeshStandardMaterial({
    color: 0xd7f2fa, metalness: 0.10, roughness: 0.16,
    transparent: true, opacity: 0.32,
    side: DoubleSide, depthWrite: false,
  })
  original.traverse(object => {
    if (!(object instanceof Mesh)) return
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    const pane = isBayWindowGlassName(object.name) || materials.some(material =>
      isBayWindowGlassName(material.name) || /^(verre|glass)([_. ]|$)/i.test(material.name),
    )
    if (pane) object.material = glassMaterial
  })

  // FBXLoader sanitises spaces and punctuation in Blender object names.
  let chairPart = original.getObjectByName('Chaise_ergonomique___siege_independant')
  original.traverse(object => {
    if (!chairPart && /chaise.*ergonomique/i.test(object.name)) chairPart = object
  })
  if (!chairPart) {
    throw new Error('Le FBX ne contient pas la chaise ergonomique indépendante attendue.')
  }

  const chairWorld = chairPart.getWorldPosition(new Vector3())
  let desk = original.children.find(object => /bureau.*chene/i.test(object.name))
  original.traverse(object => {
    if (!desk && /bureau.*chene/i.test(object.name)) desk = object
  })
  const deskBounds = desk ? new Box3().setFromObject(desk) : new Box3(
    new Vector3(-1.65, 0.0, -2.2),
    new Vector3(1.65, 1.0, -0.65),
  )

  // Place the user-authored Stream Deck on the oak desk. During the PR's
  // asset-upload phase this FBX can be absent: the workshop stays functional,
  // and the actual model appears automatically once the file is committed.
  let streamDeck: Group | null = null
  try {
    const keyboardBounds = keyboardBoundsOnDesk(original, deskBounds)
    if (!keyboardBounds) console.warn('Clavier FBX non identifié ; positionnement relatif au plateau.')
    const deck = await loadStreamDeck(deskBounds, keyboardBounds)
    streamDeck = deck
    // The room root is scaled by 0.01; attach() preserves the deck's world
    // dimensions and world-space placement when reparenting it to the FBX.
    original.attach(deck)
  } catch (cause) {
    console.warn('Stream Deck FBX indisponible ; atelier conservé sans cet accessoire.', cause)
  }

  // Use the REAL Blender wall meshes as locomotion geometry. The previous
  // four synthetic 5.35 m wall boxes were misplaced when the FBX was updated:
  // notably the front box behaved as an invisible wall inside the new room.
  // Do not add or render any procedural walls here.
  const collisionShell = new Group()
  collisionShell.name = 'Static workshop collision (FBX walls and desk)'
  const shellMaterial = new MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0, depthWrite: false,
  })
  let wallCount = 0
  original.traverse(object => {
    if (!(object instanceof Mesh) || !isArchitecturalWallName(object.name) || !object.visible) return
    // Reuse the mesh geometry in the collision proxy, preserving its global
    // Blender transform (including the cm -> m conversion). The visible model
    // is unchanged and remains the single source of wall geometry.
    const collider = new Mesh(object.geometry, shellMaterial)
    collider.name = `FBX wall collider: ${object.name}`
    collider.matrixAutoUpdate = false
    collider.matrix.copy(object.matrixWorld)
    collisionShell.add(collider)
    wallCount += 1
  })
  if (wallCount === 0) {
    console.warn('Aucun mur FBX trouvé pour la collision ; les murs ne sont pas bloquants.')
  }

  // Retain the desk collider and the persistent floor independently.
  const deskCollider = new Mesh(new BoxGeometry(3.25, 0.83, 1.35), shellMaterial)
  deskCollider.name = 'solid-desk'
  deskCollider.position.set(0, 0.42, -1.42)
  collisionShell.add(deskCollider)
  const colliderEntity = world.createTransformEntity(collisionShell, { persistent: true })
  colliderEntity.addComponent(LocomotionEnvironment, { type: EnvironmentType.STATIC })

  const rootEntity = world.createTransformEntity(original, { persistent: true })
  const chair = new Group()
  chair.name = 'Chaise à roulettes | manipulable'
  chair.position.copy(chairWorld)
  // Its pivot is precisely the centre of the independent chair in the FBX.
  const chairEntity = world.createTransformEntity(chair, { persistent: true })
  chair.attach(chairPart)
  original.updateMatrixWorld(true)
  chair.updateMatrixWorld(true)

  const chairHitbox = new Mesh(
    new BoxGeometry(0.72, 1.12, 0.71),
    new MeshBasicMaterial({ color: 0x00c9b5, transparent: true, opacity: 0.015, depthWrite: false }),
  )
  chairHitbox.name = 'Touchez la chaise pour vous asseoir'
  chairHitbox.position.set(0, -0.03, 0)
  chairHitbox.userData.vrAction = onChairSelected
  const hitboxEntity = world.createTransformEntity(chairHitbox, { parent: chairEntity, persistent: true })
  hitboxEntity.addComponent(RayInteractable)
  hitboxEntity.addComponent(PokeInteractable)
  chairHitbox.addEventListener('click', onChairSelected)

  // The model is authored at (45.433cm, 55.167cm, 20.989cm). Keep it
  // synchronized with the locomotion model, but never snap it to scene origin.
  if (Math.hypot(chairWorld.x - CHAIR_LAYOUT.spawn.x, chairWorld.z - CHAIR_LAYOUT.spawn.z) > 0.12) {
    console.warn('La chaise a changé de position dans le FBX : vérifier les ancres VR.', chairWorld)
  }

  return {
    root: original,
    chair,
    chairHitbox,
    desk: deskBounds,
    deck: streamDeck,
    setVisible(visible: boolean) {
      original.visible = visible
      chair.visible = visible
      chairHitbox.visible = visible
    },
    dispose() {
      // Dispose the hitbox separately because it was extracted from the room.
      hitboxEntity.dispose()
      chairEntity.dispose()
      rootEntity.dispose()
      colliderEntity.dispose()
      // Wall proxies borrow geometries from the FBX: do not double-dispose them.
      deskCollider.geometry.dispose()
      shellMaterial.dispose()
      const all = [original, chair]
      for (const parent of all) {
        parent.traverse(object => {
          if (!(object instanceof Mesh)) return
          object.geometry.dispose()
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            if ('map' in material && material.map) material.map.dispose()
            material.dispose()
          }
        })
      }
    },
  }
}
