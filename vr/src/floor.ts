import {
  BoxGeometry,
  EnvironmentType,
  GridHelper,
  LocomotionEnvironment,
  Mesh,
  MeshStandardMaterial,
  type World,
} from '@iwsdk/core'
import { VR_FLOOR, floorCentreY } from './floorLayout'

/**
 * A single, always-present locomotion collider for the VR player's feet.
 *
 * IWSDK player locomotion does NOT collide with a plain Three.js mesh, or
 * with a Havok PhysicsBody alone: it queries LocomotionEnvironment geometry.
 *
 * "persistent" is essential here: world.loadLevel replaces level-scoped
 * entities when switching from project selection to the Arduino workshop.
 * We intentionally create the floor once and keep its collider registered.
 */
export function createPersistentFloor(world: World) {
  const floor = new Mesh(
    new BoxGeometry(VR_FLOOR.width, VR_FLOOR.thickness, VR_FLOOR.depth),
    new MeshStandardMaterial({
      color: 0x263747,
      roughness: 0.93,
      metalness: 0.02,
    }),
  )
  floor.name = 'VR walkable floor (static collider)'
  floor.position.set(0, floorCentreY(), 0)

  // Readable spatial reference in both the browser emulator and the headset.
  // The visible grid is decorative; the SOLID BoxGeometry is the collider.
  const grid = new GridHelper(
    VR_FLOOR.width,
    VR_FLOOR.gridDivisions,
    0x4f8795,
    0x344b60,
  )
  grid.position.y = VR_FLOOR.thickness / 2 + 0.002
  grid.raycast = () => {}
  floor.add(grid)

  const entity = world.createTransformEntity(floor, { persistent: true })
  entity.addComponent(LocomotionEnvironment, {
    type: EnvironmentType.STATIC,
  })
  return entity
}
