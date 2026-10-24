import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { xrPointerId, xrPointerUv } from '../../vr/src/xrSurfacePointerEvent'

const source = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

describe('rayons WebXR sur les écrans Arduino et Stream Deck', () => {
  it('lit les coordonnées UV des événements IWSDK, y compris une intersection encapsulée', () => {
    expect(xrPointerUv({ uv: { x: 0.25, y: 0.75 } })).toEqual({ x: 0.25, y: 0.75 })
    expect(xrPointerUv({ intersection: { uv: { x: 0.1, y: 0.8 } } })).toEqual({ x: 0.1, y: 0.8 })
    expect(xrPointerUv({ intersections: [{ uv: { x: 0.2, y: 0.6 } }] })).toEqual({ x: 0.2, y: 0.6 })
    expect(xrPointerUv({ uv: { x: NaN, y: 0.2 } })).toBeNull()
    expect(xrPointerUv({})).toBeNull()
    expect(xrPointerId({ pointerId: 4 })).toBe(4)
    expect(xrPointerId({})).toBe(0)
  })

  it('expose les deux surfaces au système de rayons et de contact des mains IWSDK', () => {
    const target = source('vr/src/xrSurfacePointer.ts')
    expect(target).toContain('world.createTransformEntity(hitbox, { persistent: true })')
    expect(target).toContain('entity.addComponent(RayInteractable)')
    expect(target).toContain('entity.addComponent(PokeInteractable)')
    expect(target).toContain("hitbox.addEventListener('pointerdown'")
    expect(target).toContain("hitbox.addEventListener('pointermove'")
    expect(target).toContain("hitbox.addEventListener('pointerup'")
    expect(target).toContain('world.renderer.xr.isPresenting')
    expect(target).toContain('localMatrix.copy(surface.matrixWorld)')
    expect(target).toContain('localMatrix.decompose(hitbox.position, hitbox.quaternion, hitbox.scale)')
    expect(target).toContain('entity.dispose()')
  })

  it('route les pressions XR vers les UV des écrans, sans dupliquer les clics PC/mobile', () => {
    const monitor = source('vr/src/monitorEditor.ts')
    const deck = source('vr/src/workshop/streamDeckScreen.ts')
    for (const file of [monitor, deck]) {
      expect(file).toContain('createXRSurfacePointer(')
      expect(file).toContain('xrPointerUv(event)')
      expect(file).toContain('this.xrPointer.setEnabled(value)')
      expect(file).toContain('this.xrPointer.setEnabled(false)')
      expect(file).toContain('this.xrPointer.dispose()')
      expect(file).not.toContain("controller.addEventListener('selectstart'")
      expect(file).toContain("window.addEventListener('pointerdown', this.onPointerDown, true)")
    }
    expect(monitor).toContain('monitorPointFromUv(uv)')
    expect(monitor).toContain('this.press(point)')
    expect(monitor).toContain('this.release(point)')
    expect(deck).toContain('deckPointFromUv(uv)')
    expect(deck).toContain('this.activate(action)')
    expect(deck).toContain('this.setHover(action)')
  })

  it('ne conserve aucune cible XR active lorsque les écrans sont éteints', () => {
    const monitor = source('vr/src/monitorEditor.ts')
    const deck = source('vr/src/workshop/streamDeckScreen.ts')
    expect(monitor).toContain('this.xrPointer.setEnabled(false)')
    expect(deck).toContain('this.xrPointer.setEnabled(false)')
    expect(source('vr/src/xrSurfacePointer.ts')).toContain('hitbox.visible = enabled')
  })
})
