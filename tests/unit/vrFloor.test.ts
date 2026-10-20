import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { floorCentreY, floorCoversPosition, VR_FLOOR } from '../../vr/src/floorLayout'

describe('sol physique et apparition du joueur en VR', () => {
  it('place le dessus du sol à la hauteur des pieds du joueur', () => {
    expect(VR_FLOOR.width).toBeGreaterThanOrEqual(10)
    expect(VR_FLOOR.depth).toBeGreaterThanOrEqual(10)
    expect(VR_FLOOR.thickness).toBeGreaterThan(0)
    expect(floorCentreY() + VR_FLOOR.thickness / 2).toBeCloseTo(0)
    const config = JSON.parse(readFileSync(resolve(process.cwd(), 'vr/iwsdk.config.json'), 'utf8'))
    expect(config.world.render.camera.position[1]).toBeGreaterThan(VR_FLOOR.surfaceY)
    expect(config.world.features.locomotion).toBeTruthy()
  })

  it('garde le point de départ au centre de la surface praticable', () => {
    expect(floorCoversPosition(0, 0)).toBe(true)
    expect(floorCoversPosition(2, -3)).toBe(true)
    expect(floorCoversPosition(VR_FLOOR.width, 0)).toBe(false)
    expect(floorCoversPosition(0, VR_FLOOR.depth)).toBe(false)
    expect(floorCoversPosition(Number.NaN, 0)).toBe(false)
  })

  it('enregistre un collider locomotion persistant entre les scènes', () => {
    const floor = readFileSync(resolve(process.cwd(), 'vr/src/floor.ts'), 'utf8')
    const main = readFileSync(resolve(process.cwd(), 'vr/src/main.ts'), 'utf8')
    expect(floor).toContain('createTransformEntity(floor, { persistent: true })')
    expect(floor).toContain('entity.addComponent(LocomotionEnvironment')
    expect(floor).toContain('type: EnvironmentType.STATIC')
    expect(main).toContain('const walkableFloor = createPersistentFloor(world)')
    expect(main.indexOf('createPersistentFloor(world)')).toBeLessThan(main.lastIndexOf('await world.loadLevel('))
  })
})
