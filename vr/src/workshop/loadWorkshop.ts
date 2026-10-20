import {
  Box3, BoxGeometry, EnvironmentType, Group, LocomotionEnvironment,
  Mesh, MeshBasicMaterial, PokeInteractable,
  RayInteractable, Vector3, type World,
} from '@iwsdk/core'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { CHAIR_LAYOUT } from './chairMotion'

const FBX_URL = `${import.meta.env.BASE_URL}models/Atelier_Electronique.fbx`
export const WORKSHOP_FBX_PATH = 'vr/public/models/Atelier_Electronique.fbx'

type Entity = ReturnType<World['createTransformEntity']>

export type LoadedWorkshop = {
  root: Group
  chair: Group
  chairHitbox: Mesh
  desk: Box3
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
  const original = await new FBXLoader().loadAsync(FBX_URL)
  original.name = 'Atelier_Electronique (FBX)'
  original.scale.setScalar(0.01)
  original.updateMatrixWorld(true)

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

  // Coarse non-rendering collision shells keep the player inside the authored
  // 5.36 x 5.36 m room and stop walking through the solid desk. We intentionally
  // leave the FBX mesh itself untouched to preserve its appearance.
  const collisionShell = new Group()
  collisionShell.name = 'Static workshop collision (walls and desk)'
  const shellMaterial = new MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0, depthWrite: false,
  })
  const addBox = (name: string, width: number, height: number, depth: number,
    x: number, y: number, z: number) => {
    const block = new Mesh(new BoxGeometry(width, height, depth), shellMaterial)
    block.name = name
    block.position.set(x, y, z)
    collisionShell.add(block)
  }
  addBox('wall-left', 0.16, 2.86, 5.35, -2.69, 1.43, 0)
  addBox('wall-right', 0.16, 2.86, 5.35, 2.69, 1.43, 0)
  addBox('wall-rear', 5.35, 2.86, 0.16, 0, 1.43, -2.69)
  addBox('wall-front', 5.35, 2.86, 0.16, 0, 1.43, 2.69)
  addBox('solid-desk', 3.25, 0.83, 1.35, 0, 0.42, -1.42)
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
      const all = [original, chair, collisionShell]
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
