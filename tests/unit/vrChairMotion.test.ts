import { describe, expect, it } from 'vitest'
import {
  advanceChair, chairCanOccupy, CHAIR_LAYOUT, moveBrowserChair,
  initialChairState, sitOnChair, standFromChair,
} from '../../vr/src/workshop/chairMotion'
import { isArchitecturalWallName, isBayWindowGlassName, isObsoleteFrontWallMask } from '../../vr/src/workshop/walls'
import { existsSync, readFileSync } from 'node:fs'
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
    expect(src).toContain('if (this.browserMode) this.world.player.position.y = -0.4')
    expect(src).toContain('this.browserMode) return')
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
    expect(isBayWindowGlassName('Vitrage baie vitree')).toBe(true)
    expect(isBayWindowGlassName('Baie vitree cadre acier')).toBe(false)
    expect(isBayWindowGlassName('Porte bois')).toBe(false)
    expect(source).toContain('new MeshStandardMaterial({')
    expect(source).toContain('isBayWindowGlassName(object.name)')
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

  it('valide la destination du navigateur seulement si la chaise entière reste dans la zone libre', () => {
    const initial = sitOnChair(initialChairState())
    const next = moveBrowserChair(initial, { x: initial.x + 0.15, z: initial.z + 0.15 })
    expect(next).not.toBe(initial)
    expect(next.seated).toBe(true)
    expect(next.x).toBeCloseTo(initial.x + 0.15)
    expect(next.z).toBeCloseTo(initial.z + 0.15)
    expect(moveBrowserChair(next, { x: 0, z: -1.1 })).toBe(next)
    expect(moveBrowserChair(next, { x: 3, z: 0 })).toBe(next)
    expect(moveBrowserChair(next, { x: NaN, z: 0.4 })).toBe(next)
    expect(moveBrowserChair(next, { x: next.x, z: next.z })).toBe(next)
    expect(moveBrowserChair(standFromChair(next), { x: 0.3, z: 1 })).toMatchObject({
      seated: false, x: next.x, z: next.z,
    })
  })

  it('relie la locomotion assise du navigateur à la chaise FBX et à la hauteur de vue', () => {
    const chairSession = readFileSync(resolve('vr/src/workshop/chairSession.ts'), 'utf8')
    const navigation = readFileSync(resolve('vr/src/browserNavigation.ts'), 'utf8')
    const main = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    expect(navigation).toContain('this.isSeated() ? chairCanOccupy : browserWorkshopCanOccupy')
    expect(navigation).not.toContain('if (!this.isSeated())')
    expect(chairSession).toContain('moveBrowserSeated(x: number, z: number): void')
    expect(chairSession).toContain('const next = moveBrowserChair(this.chairMotion, { x, z })')
    expect(chairSession).toContain('this.workshop.chair.position.set(next.x, this.workshop.chair.position.y, next.z)')
    expect(chairSession).toContain('this.workshop.chair.updateMatrixWorld(true)')
    expect(chairSession).toContain('this.placePlayer()')
    expect(chairSession).toContain('this.world.player.position.y = -0.4')
    expect(main).toContain('chairSession.moveBrowserSeated(x, z)')
    expect(main).toContain('if (chairSession.isSeated)')
  })

  it('place le Stream Deck réel à gauche du clavier et le pose sur le bureau', () => {
    const loader = readFileSync(resolve('vr/src/workshop/streamDeck.ts'), 'utf8')
    const workshop = readFileSync(resolve('vr/src/workshop/loadWorkshop.ts'), 'utf8')
    // The staged branch can work without the asset; the PR must remain
    // unmerged until the user has uploaded the authored binary FBX.
    expect(loader).toContain("models/Stream_Deck.fbx")
    expect(loader).toContain('stream.*deck.*assemblage')
    expect(loader).toContain('deck.add(assembly)')
    expect(loader).toContain('width: 0.246')
    expect(loader).toContain('keyboardBoundsOnDesk(workshop: Group, deskBounds: Box3)')
    expect(loader).toContain('streamDeckDeskPoint(deskBounds, { width: size.x, depth: size.z }, keyboardBounds)')
    expect(loader).toContain('yawDegrees: 18')
    expect(loader).toContain('deskBounds.max.y - bounds.min.y')
    expect(loader).toContain('MathUtils.degToRad(STREAM_DECK_PLACEMENT.yawDegrees)')
    expect(workshop).toContain('await loadStreamDeck(deskBounds, keyboardBounds)')
    expect(workshop).toContain('const keyboardBounds = keyboardBoundsOnDesk(original, deskBounds)')
    expect(workshop).toContain('original.attach(deck)')

    const fbxPath = resolve('vr/public/models/Stream_Deck.fbx')
    if (existsSync(fbxPath)) {
      const bytes = readFileSync(fbxPath)
      expect(bytes.byteLength).toBeGreaterThan(100_000)
      expect(bytes.subarray(0, 18).toString('ascii')).toBe('Kaydara FBX Binary')
      expect(bytes.readUInt32LE(23)).toBeGreaterThanOrEqual(7400)
      expect(bytes.includes(Buffer.from('Stream Deck | assemblage', 'utf8'))).toBe(true)
    }
  })

})
