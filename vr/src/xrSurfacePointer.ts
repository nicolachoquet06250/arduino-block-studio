import { PokeInteractable, RayInteractable, type World } from '@iwsdk/core'
import { DoubleSide, Matrix4, Mesh, MeshBasicMaterial } from 'three'
import type { XRSurfacePointerEvent } from './xrSurfacePointerEvent'

export type XRSurfacePointer = {
  setEnabled(enabled: boolean): void
  dispose(): void
}

type PointerHandlers = {
  down: (event: XRSurfacePointerEvent) => void
  move: (event: XRSurfacePointerEvent) => void
  up: (event: XRSurfacePointerEvent) => void
  leave?: (event: XRSurfacePointerEvent) => void
  cancel?: (event: XRSurfacePointerEvent) => void
}

/**
 * IWSDK rays/pokes only intersect registered ECS targets. Keep the real FBX
 * screen in its own hierarchy and register an invisible, UV-identical mesh:
 * createTransformEntity(realMesh) would reparent it out of the FBX assembly.
 *
 * Persistent ownership is essential: returning from "Mes projets" reloads an
 * IWSDK level, but the workshop FBX and its two screen controllers are reused.
 */
export function createXRSurfacePointer(
  world: World, surface: Mesh, handlers: PointerHandlers,
): XRSurfacePointer {
  const material = new MeshBasicMaterial({
    side: DoubleSide, transparent: true, opacity: 0, colorWrite: false,
    depthWrite: false, depthTest: false,
  })
  // Share geometry, including its original curved UVs, without cloning or moving
  // the visible physical FBX display.
  const hitbox = new Mesh(surface.geometry, material)
  hitbox.name = `${surface.name} | IWSDK XR ray/poke`
  const localMatrix = new Matrix4()
  const syncTransform = () => {
    surface.updateWorldMatrix(true, false)
    hitbox.parent?.updateWorldMatrix(true, false)
    localMatrix.copy(surface.matrixWorld)
    if (hitbox.parent) localMatrix.premultiply(hitbox.parent.matrixWorld.clone().invert())
    localMatrix.decompose(hitbox.position, hitbox.quaternion, hitbox.scale)
  }
  syncTransform()
  const entity = world.createTransformEntity(hitbox, { persistent: true })
  entity.addComponent(RayInteractable)
  entity.addComponent(PokeInteractable)
  hitbox.visible = false
  // pmndrs pointer-events augments Object3D at runtime; capture is optional
  // on older IWSDK versions, so normal ray events remain the fallback.
  const capturable = hitbox as Mesh & {
    setPointerCapture?: (pointerId: number) => void
    releasePointerCapture?: (pointerId: number) => void
  }
  const onDown = (event: unknown) => {
    if (!hitbox.visible || !world.renderer.xr.isPresenting) return
    handlers.down(event as XRSurfacePointerEvent)
    const pointerId = (event as XRSurfacePointerEvent).pointerId
    if (typeof pointerId === 'number') capturable.setPointerCapture?.(pointerId)
    ;(event as XRSurfacePointerEvent).stopPropagation?.()
  }
  const onMove = (event: unknown) => {
    if (!hitbox.visible || !world.renderer.xr.isPresenting) return
    handlers.move(event as XRSurfacePointerEvent)
    ;(event as XRSurfacePointerEvent).stopPropagation?.()
  }
  const onUp = (event: unknown) => {
    if (!hitbox.visible || !world.renderer.xr.isPresenting) return
    handlers.up(event as XRSurfacePointerEvent)
    const pointerId = (event as XRSurfacePointerEvent).pointerId
    if (typeof pointerId === 'number') capturable.releasePointerCapture?.(pointerId)
    ;(event as XRSurfacePointerEvent).stopPropagation?.()
  }
  const onLeave = (event: unknown) => {
    if (world.renderer.xr.isPresenting) handlers.leave?.(event as XRSurfacePointerEvent)
  }
  const onCancel = (event: unknown) => {
    if (world.renderer.xr.isPresenting) handlers.cancel?.(event as XRSurfacePointerEvent)
    const pointerId = (event as XRSurfacePointerEvent).pointerId
    if (typeof pointerId === 'number') capturable.releasePointerCapture?.(pointerId)
  }
  hitbox.addEventListener('pointerdown', onDown)
  hitbox.addEventListener('pointerenter', onMove)
  hitbox.addEventListener('pointermove', onMove)
  hitbox.addEventListener('pointerup', onUp)
  hitbox.addEventListener('pointerleave', onLeave)
  hitbox.addEventListener('pointercancel', onCancel)
  const stopTracking = world.onXRFrame(syncTransform)
  return {
    setEnabled(enabled) {
      if (enabled) syncTransform()
      hitbox.visible = enabled
    },
    dispose() {
      hitbox.visible = false
      stopTracking()
      hitbox.removeEventListener('pointerdown', onDown)
      hitbox.removeEventListener('pointerenter', onMove)
      hitbox.removeEventListener('pointermove', onMove)
      hitbox.removeEventListener('pointerup', onUp)
      hitbox.removeEventListener('pointerleave', onLeave)
      hitbox.removeEventListener('pointercancel', onCancel)
      entity.dispose()
      material.dispose()
    },
  }
}
