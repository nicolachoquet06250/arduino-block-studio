import { describe, expect, it } from 'vitest'
import {
  advanceChair, chairCanOccupy, CHAIR_LAYOUT,
  initialChairState, sitOnChair, standFromChair,
} from '../../vr/src/workshop/chairMotion'
import { isArchitecturalWallName, isObsoleteFrontWallMask, isRightBayGlassPanel, isWorkshopGlassSurface } from '../../vr/src/workshop/walls'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const centered = { x: 0, y: 0 }
const forward = { x: 0, z: -1 }

describe('fauteuil à roulettes Meta Quest', () => {
  it('garde la chaise dans la pièce et hors du bureau', () => {
    expect(chairCanOccupy(CHAIR_LAYOUT.spawn)).toBe(true)
    expect(chairCanOccupy({ x: 0, z: -1.1 })).toBe(false)
    expect(chairCanOccupy({ x: 2.3, z: 0.4 })).toBe(false)
    let chair = sitOnChair(initialChairState())
    for (let index = 0; index < 1000; index++)
      chair = advanceChair(chair, { x: 0, y: -1 }, centered, forward, 0.016)
    expect(chairCanOccupy(chair)).toBe(true)
    expect(chair.z).toBeGreaterThan(CHAIR_LAYOUT.desk.maxZ)
  })

  it('déplace la chaise et le joueur sur le joystick droit', () => {
    const chair = sitOnChair(initialChairState())
    const moved = advanceChair(chair, { x: 0.75, y: -0.8 }, centered, forward, 0.05)
    expect(moved.seated).toBe(true)
    expect(moved.x).toBeGreaterThan(chair.x)
    expect(moved.z).toBeLessThan(chair.z)
    expect(advanceChair(chair, centered, centered, forward, 0.05).x).toBe(chair.x)
    expect(advanceChair(chair, centered, centered, forward, 0.05).z).toBe(chair.z)
  })

  it('se lève sur une impulsion avant du joystick gauche', () => {
    const seated = sitOnChair(initialChairState())
    // Require a genuinely centred stick before arming the stand command.
    const armed = advanceChair(seated, centered, centered, forward, 0.016)
    expect(armed.leftArmed).toBe(true)
    const stood = advanceChair(armed, centered, { x: 0, y: -0.95 }, forward, 0.016)
    expect(stood.seated).toBe(false)
    expect(stood.leftArmed).toBe(false)
  })

  it('n’interprète pas un stick maintenu comme une nouvelle impulsion', () => {
    let chair = sitOnChair(initialChairState())
    chair = advanceChair(chair, centered, { x: 0, y: -0.95 }, forward, 0.016)
    expect(chair.seated).toBe(true)
    chair = advanceChair(chair, centered, { x: 0, y: -0.95 }, forward, 0.016)
    expect(chair.seated).toBe(true)
    chair = advanceChair(chair, centered, centered, forward, 0.016)
    expect(chair.leftArmed).toBe(true)
  })

  it('interdit le déplacement quand le joueur est debout', () => {
    const standing = standFromChair(sitOnChair(initialChairState()))
    expect(advanceChair(standing, { x: 1, y: -1 }, centered, forward, 1)).toBe(standing)
  })

  it('désactive la locomotion normale assis puis la rétablit debout', () => {
    const src = readFileSync(resolve('vr/src/workshop/chairSession.ts'), 'utf8')
    expect(src).toContain('locomotion.config.slidingSpeed.value = 0')
    expect(src).toContain('locomotion.config.turningAngle.value = 0')
    expect(src).toContain('locomotion.config.slidingSpeed.value = settings.slidingSpeed')
    expect(src).toContain('locomotion.config.turningAngle.value = settings.turningAngle')
    expect(src).toContain('locomotion.setPlayerPosition(next)')
    expect(src).toContain('updateBrowser(axis: { forward: number; right: number }, yaw: number, seconds: number)')
    expect(src).toContain('this.moveChair(updated)')
    expect(src).toContain('if (this.browserMode) this.world.player.position.y = -0.4')
  })

  it('ne crée plus de mur artificiel au milieu de la scène 3D', () => {
    for (const name of [
      'Mur arriere | enduit mineral | sommets modeles',
      'Mur_avant___fermeture_de_la_piece',
      'Mur gauche | reservation double porte',
      'Mur droit | reservation baie vitree',
    ]) {
      expect(isArchitecturalWallName(name)).toBe(true)
    }
    expect(isArchitecturalWallName('Mur | prises secteur et interrupteur')).toBe(false)
    expect(isArchitecturalWallName('Bureau | chene massif et structure acier')).toBe(false)

    const source = readFileSync(resolve('vr/src/workshop/loadWorkshop.ts'), 'utf8')
    for (const name of ['wall-front', 'wall-rear', 'wall-left', 'wall-right']) {
      expect(source).not.toContain(`addBox('${name}'`)
    }
    expect(source).toContain('isArchitecturalWallName(object.name)')
    expect(source).toContain('collider.matrix.copy(object.matrixWorld)')
    expect(source).toContain("deskCollider.name = 'solid-desk'")
    expect(source).toContain('colliderEntity.addComponent(LocomotionEnvironment')
    // Glazing gets the same physical shader on headset and browser.
    for (const [mesh, materials] of [
      ['Vitrage baie vitree 01', ['Verre translucide']],
      ['Pane 2', ['glass']],
      ['Mesh 87', ['Vitrage transparent']],
    ] as const) expect(isWorkshopGlassSurface(mesh, materials)).toBe(true)
    for (const mesh of [
      'Mur droit | reservation baie vitree',
      'Baie vitree | cadre aluminium',
      'Fenetre | montant',
      'Structure acier du chassis',
    ]) expect(isWorkshopGlassSurface(mesh, ['Matériau standard'])).toBe(false)
    expect(source).toContain('new MeshPhysicalMaterial({')
    expect(source).toContain('transmission: 0.82')
    expect(source).toContain('clearcoat: 0.55')
    expect(source).toContain('isWorkshopGlassSurface(object.name, materialNames, new Box3().setFromObject(object))')
    const rightBay = { min: { x: 2.18, y: 0.6, z: -1.8 }, max: { x: 2.2, y: 2.0, z: -0.7 } }
    expect(isRightBayGlassPanel(rightBay)).toBe(true)
    expect(isWorkshopGlassSurface('Object_097', ['Material_03'], rightBay)).toBe(true)
    expect(isWorkshopGlassSurface('Cadre aluminium', ['Material_03'], rightBay)).toBe(false)
    expect(isRightBayGlassPanel({ min: { x: 2.18, y: 0.6, z: -1.8 }, max: { x: 2.35, y: 2, z: -0.7 } })).toBe(false)
  })

  it('masque uniquement le mur avant de prévisualisation qui traverse la pièce', () => {
    const obsoleteNames = [
      'Mur avant | masque pour la vue ouverte',
      'Mur_avant___masque_pour_la_vue_ouverte',
      'Mur_avant___masque_pour_la_vue_ouverte.001',
    ]
    for (const name of obsoleteNames) {
      expect(isObsoleteFrontWallMask(name)).toBe(true)
      expect(isArchitecturalWallName(name)).toBe(false)
    }

    // Do not hide the *real* front wall, other outside walls, doors or desk.
    for (const name of [
      'Mur avant | fermeture de la piece',
      'Mur_avant___fermeture_de_la_piece',
      'Mur gauche | reservation double porte',
      'Mur droit | reservation baie vitree',
      'Mur arriere | enduit mineral',
      'Porte bois | vantail droit',
      'Bureau | chene massif et structure acier',
    ]) {
      expect(isObsoleteFrontWallMask(name)).toBe(false)
    }
    expect(isArchitecturalWallName('Mur avant | fermeture de la piece')).toBe(true)

    // The author may remove the obsolete mesh directly in a later Blender
    // export. That is ALSO valid: this safety filter must be idempotent.
    const fbx = readFileSync(resolve('vr/public/models/Atelier_Electronique.fbx'))
    expect(fbx.subarray(0, 18).toString('ascii')).toBe('Kaydara FBX Binary')
    expect(fbx.byteLength).toBeGreaterThan(1_000_000)

    const source = readFileSync(resolve('vr/src/workshop/loadWorkshop.ts'), 'utf8')
    expect(source).toContain('if (!isObsoleteFrontWallMask(object.name)) return')
    expect(source).toContain('part.visible = false')
    expect(source).toContain('if (part instanceof Mesh) part.raycast = () => {}')
    expect(source).toContain('!isArchitecturalWallName(object.name) || !object.visible')
    expect(source).toContain('colliderEntity.addComponent(LocomotionEnvironment')
  })

  it('charge le FBX depuis le workshop et isole la chaise indépendante', () => {
    const src = readFileSync(resolve('vr/src/workshop/loadWorkshop.ts'), 'utf8')
    const main = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    expect(src).toContain("models/Atelier_Electronique.fbx")
    expect(src).toContain('new FBXLoader(manager).loadAsync(FBX_URL)')
    expect(src).toContain('await Promise.all([')
    expect(src).toContain('assetsReady')
    expect(src).toContain('original.scale.setScalar(0.01)')
    expect(src).toContain('chair.attach(chairPart)')
    expect(src).toContain('hitboxEntity.addComponent(PokeInteractable)')
    expect(main).toContain("loadWorkshop(world, () => chairSession.sit())")
    expect(main).toContain('chairSession.leaveWorkshop()')
  })
})
