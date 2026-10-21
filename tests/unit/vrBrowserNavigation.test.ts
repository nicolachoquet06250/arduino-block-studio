// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  BrowserNavigation, browserWorkshopCanOccupy, isHeadsetBrowser, lookAngles, MAX_PITCH,
  movementAxes, movementDelta, slideOnObstacles,
} from '../../vr/src/browserNavigation'

function browserFixture(touch = false) {
  document.body.innerHTML = '<div id="scene-container"></div><nav id="browser-touch-controls" hidden>' +
    ['arrowup', 'arrowleft', 'arrowdown', 'arrowright']
      .map(value => '<button data-move="' + value + '">' + value + '</button>').join('') + '</nav>'
  const canvas = document.createElement('canvas')
  document.getElementById('scene-container')!.append(canvas)
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: touch })))
  const frames: FrameRequestCallback[] = []
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => {
    frames.push(callback)
    return frames.length
  }))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const world = {
    renderer: { domElement: canvas },
    camera: { rotation: { x: 0, y: 0, set: vi.fn() }, position: { x: 0, z: 0 } },
    player: { position: { x: 0, y: 0, z: 0 } },
  }
  return { canvas, world, frames }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('navigation à la première personne dans le navigateur VR', () => {
  it('limite le regard vertical à 60 degrés et conserve la rotation horizontale illimitée', () => {
    const up = lookAngles(0, 0, 9000, -9000)
    expect(up.pitch).toBe(MAX_PITCH)
    expect(up.yaw).toBe(-18)
    const down = lookAngles(up.yaw, up.pitch, -18000, 9000)
    expect(down.pitch).toBe(-MAX_PITCH)
    expect(down.yaw).toBe(18)
  })

  it('avance dans la direction horizontale de la caméra avec ZQWS, ZQSD, WASD et les flèches', () => {
    expect(movementAxes(new Set(['z', 'q']))).toEqual({ forward: 1, right: -1 })
    expect(movementAxes(new Set(['w', 'arrowright']))).toEqual({ forward: 1, right: 1 })
    expect(movementAxes(new Set(['s', 'arrowleft']))).toEqual({ forward: -1, right: -1 })
    expect(movementAxes(new Set(['arrowup', 'arrowdown']))).toEqual({ forward: 0, right: 0 })
    expect(movementDelta({ forward: 1, right: 0 }, 0, 0.05).z).toBeLessThan(0)
    expect(browserWorkshopCanOccupy({ x: 0, z: 0 })).toBe(true)
    expect(browserWorkshopCanOccupy({ x: 0, z: -0.5 })).toBe(false)
    expect(browserWorkshopCanOccupy({ x: 3, z: 0 })).toBe(false)
    const turned = movementDelta({ forward: 1, right: 0 }, Math.PI / 2, 0.05)
    expect(turned.x).toBeCloseTo(-0.1125)
    expect(turned.z).toBeCloseTo(0)
    const slide = slideOnObstacles({ x: 0, z: 0 }, { x: 1, z: -1 }, next => next.x < 1)
    expect(slide).toEqual({ x: 0, z: -1 })
  })

  it('masque le bouton VR sur PC et téléphone sans supprimer la fonction XR du casque', () => {
    expect(isHeadsetBrowser('Mozilla/5.0 Chrome/131 Windows')).toBe(false)
    expect(isHeadsetBrowser('Mozilla/5.0 Android Mobile Safari')).toBe(false)
    expect(isHeadsetBrowser('Mozilla/5.0 OculusBrowser/41 Meta Quest')).toBe(true)
    expect(isHeadsetBrowser('PicoBrowser/14')).toBe(true)
    const html = readFileSync(resolve('vr/index.html'), 'utf8')
    const main = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    const config = JSON.parse(readFileSync(resolve('vr/iwsdk.config.json'), 'utf8'))
    expect(html).toContain('id="enter-vr" type="button" hidden')
    expect(main).toContain('enterButton.hidden = !headsetBrowser')
    expect(main).toContain('browserNavigation.setImmersive(headsetBrowser && immersed)')
    expect(main).toContain("document.documentElement.classList.toggle('vr-native-headset', headsetBrowser)")
    expect(html).toContain('html:not(.vr-native-headset) #enter-vr')
    // Production must never inject the desktop XR emulator: it impersonates a
    // headset and steals both the app's browser controls and pointer focus.
    expect(config.dev.emulator.injectOnBuild).toBe(false)
    expect(config.dev.emulator.activation).not.toBe('always')
    expect(config.world.xr.offer).toBe('none')
    expect(main).toContain('world.launchXR()')
    expect(main).toContain('world.exitXR()')
    expect(config.world.features.locomotion.browserControls).toBe(false)
  })

  it('verrouille la souris au clic sur le canvas et pilote la caméra existante uniquement hors XR', () => {
    const { canvas, world, frames } = browserFixture()
    let locked: Element | null = null
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked })
    const requestLock = vi.fn(() => { locked = canvas; return Promise.resolve() })
    Object.defineProperty(canvas, 'requestPointerLock', { configurable: true, value: requestLock })
    const moveRig = vi.fn((x: number, z: number) => {
      world.player.position.x = x
      world.player.position.z = z
    })
    const navigation = new BrowserNavigation(world as never, () => 'workshop', () => false, 'Chrome Windows', moveRig)
    const down = new Event('pointerdown', { bubbles: true, cancelable: true })
    Object.defineProperties(down, {
      pointerType: { value: 'mouse' },
      button: { value: 0 },
    })
    canvas.dispatchEvent(down)
    expect(requestLock).toHaveBeenCalledOnce()
    // Escape should release the browser pointer and the trailing click should
    // never immediately re-capture it. A fresh mouse press can lock again.
    document.dispatchEvent(new Event('pointerlockchange'))
    locked = null
    document.dispatchEvent(new Event('pointerlockchange'))
    canvas.click()
    expect(requestLock).toHaveBeenCalledOnce()
    canvas.dispatchEvent(down)
    expect(requestLock).toHaveBeenCalledTimes(2)
    const move = new MouseEvent('mousemove')
    Object.defineProperties(move, {
      movementX: { value: -500 },
      movementY: { value: -3000 },
    })
    document.dispatchEvent(move)
    expect(world.camera.rotation.set).toHaveBeenCalledWith(MAX_PITCH, 1, 0, 'YXZ')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }))
    frames[0]!(1000)
    frames[1]!(1016)
    expect(world.player.position.x).toBeLessThan(0)
    expect(moveRig).toHaveBeenCalled()
    navigation.setImmersive(true)
    const count = world.camera.rotation.set.mock.calls.length
    document.dispatchEvent(move)
    frames[2]!(1032)
    expect(world.camera.rotation.set).toHaveBeenCalledTimes(count)
    navigation.dispose()
    Reflect.deleteProperty(document, 'pointerLockElement')
  })

  it('autorise le regard tactile et des flèches de déplacement sur téléphone', () => {
    const { canvas, world, frames } = browserFixture(true)
    const navigation = new BrowserNavigation(world as never, () => 'home', () => false, 'Android Mobile')
    const buttons = document.getElementById('browser-touch-controls')!
    expect(buttons.hidden).toBe(false)
    const touch = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, {
        pointerType: { value: 'touch' },
        pointerId: { value: 7 },
        clientX: { value: x },
        clientY: { value: y },
      })
      canvas.dispatchEvent(event)
    }
    touch('pointerdown', 100, 100)
    touch('pointermove', 145, 110)
    expect(world.camera.rotation.set).toHaveBeenCalledWith(-0.03, -0.135, 0, 'YXZ')
    const forward = buttons.querySelector<HTMLButtonElement>('[data-move="arrowup"]')!
    const press = new Event('pointerdown', { bubbles: true, cancelable: true })
    Object.defineProperty(press, 'pointerId', { value: 9 })
    forward.dispatchEvent(press)
    frames[0]!(1000)
    frames[1]!(1016)
    expect(world.player.position.z).toBeLessThan(0)
    navigation.setImmersive(true)
    expect(buttons.hidden).toBe(true)
    navigation.dispose()
  })
})
