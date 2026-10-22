// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bindBrowserChairToggle } from '../../vr/src/workshop/browserChairToggle'
import { CHAIR_LAYOUT } from '../../vr/src/workshop/chairMotion'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  BrowserNavigation, browserWorkshopCanOccupy, isHeadsetBrowser, joystickAxes, lookAngles, MAX_PITCH,
  movementAxes, movementDelta, slideOnObstacles,
} from '../../vr/src/browserNavigation'

function browserFixture(touch = false) {
  document.body.innerHTML = '<div id="scene-container"></div><nav id="browser-touch-controls" hidden>' +
    '<button id="browser-movement-joystick" type="button"><span class="browser-joystick-thumb"></span></button></nav>'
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
    // Analog input retains speed proportional to deflection, unlike keys.
    expect(movementDelta({ forward: 0.35, right: 0 }, 0, 0.05).z).toBeCloseTo(-0.039375)
    expect(movementDelta({ forward: 1, right: 1 }, 0, 0.05).z).toBeCloseTo(-0.1125 / Math.SQRT2)
    expect(joystickAxes(0, 0, 70)).toEqual({ forward: 0, right: 0 })
    expect(joystickAxes(3, 4, 70)).toEqual({ forward: 0, right: 0 })
    const diagonal = joystickAxes(45, -45, 70)
    expect(diagonal.forward).toBeGreaterThan(0.5)
    expect(diagonal.right).toBeCloseTo(diagonal.forward)
    expect(Math.hypot(joystickAxes(200, -200, 70).forward, joystickAxes(200, -200, 70).right)).toBeCloseTo(1)
    expect(joystickAxes(NaN, 0, 70)).toEqual({ forward: 0, right: 0 })
    expect(browserWorkshopCanOccupy({ x: 0, z: 0 })).toBe(true)
    expect(browserWorkshopCanOccupy({ x: 0, z: -0.8 })).toBe(false)
    expect(browserWorkshopCanOccupy({ x: 3, z: 0 })).toBe(false)
    // The browser player fits beside the actual desk, unlike the rolling chair.
    expect(browserWorkshopCanOccupy({ x: 1.8, z: -1 })).toBe(true)
    expect(browserWorkshopCanOccupy({ x: 1.5, z: -1 })).toBe(false)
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

  it('bascule assis debout depuis le bouton navigateur sans recharger la scène WebGL', () => {
    const button = document.createElement('button')
    button.hidden = true
    document.body.append(button)
    const session = {
      isSeated: false,
      sit: vi.fn(() => { session.isSeated = true }),
      stand: vi.fn(() => { session.isSeated = false }),
    }
    const refreshScene = vi.fn()
    const control = bindBrowserChairToggle(button, session, refreshScene)

    control.sync(false)
    expect(button.hidden).toBe(true)
    button.click()
    expect(session.sit).not.toHaveBeenCalled()

    control.sync(true)
    expect(button.hidden).toBe(false)
    expect(button.textContent).toBe('S’asseoir sur la chaise')
    expect(button.getAttribute('aria-pressed')).toBe('false')

    button.click()
    expect(session.sit).toHaveBeenCalledOnce()
    expect(session.isSeated).toBe(true)
    expect(button.textContent).toBe('Se lever de la chaise')
    expect(button.getAttribute('aria-pressed')).toBe('true')

    button.click()
    expect(session.stand).toHaveBeenCalledOnce()
    expect(session.isSeated).toBe(false)
    expect(button.textContent).toBe('S’asseoir sur la chaise')
    expect(button.getAttribute('aria-pressed')).toBe('false')
    expect(refreshScene).toHaveBeenCalledTimes(2)

    control.sync(false)
    expect(button.hidden).toBe(true)
    control.dispose()
    control.sync(true)
    button.click()
    expect(session.sit).toHaveBeenCalledOnce()
  })

  it('verrouille la souris au clic sur le canvas et pilote la caméra existante uniquement hors XR', () => {
    const { canvas, world, frames } = browserFixture()
    let locked: Element | null = null
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked })
    const requestLock = vi.fn(() => { locked = canvas; return Promise.resolve() })
    Object.defineProperty(canvas, 'requestPointerLock', { configurable: true, value: requestLock })
    const exitLock = vi.fn(() => { locked = null })
    Object.defineProperty(document, 'exitPointerLock', { configurable: true, value: exitLock })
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
    // A locked mouse click on a spatial button triggers its action but must
    // not release Pointer Lock, including after "Voir les blocs" is opened.
    const spatialAction = vi.fn()
    canvas.addEventListener('click', spatialAction)
    canvas.click()
    expect(spatialAction).toHaveBeenCalledOnce()
    expect(locked).toBe(canvas)
    expect(exitLock).not.toHaveBeenCalled()
    const main = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    const showBlocks = main.split("button('Voir les blocs',")[1]?.split("}, 'teal'")[0]
    expect(showBlocks).toContain('monitorEditor?.setVisible(true)')
    expect(showBlocks).not.toContain('exitPointerLock')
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
    Reflect.deleteProperty(document, 'exitPointerLock')
  })

  it('autorise le regard tactile et un joystick analogique diagonal sur téléphone', () => {
    const { canvas, world, frames } = browserFixture(true)
    const navigation = new BrowserNavigation(world as never, () => 'home', () => false, 'Android Mobile')
    const controls = document.getElementById('browser-touch-controls')!
    const joystick = document.getElementById('browser-movement-joystick') as HTMLButtonElement
    expect(controls.hidden).toBe(false)
    expect(controls.querySelectorAll('[data-move]')).toHaveLength(0)
    vi.spyOn(joystick, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 148, height: 148,
    } as DOMRect)

    const pointer = (element: EventTarget, type: string, id: number, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, {
        pointerType: { value: 'touch' },
        pointerId: { value: id },
        button: { value: 0 },
        clientX: { value: x },
        clientY: { value: y },
      })
      element.dispatchEvent(event)
    }

    // Right thumb may look around while left thumb continuously walks.
    pointer(canvas, 'pointerdown', 7, 100, 100)
    pointer(canvas, 'pointermove', 7, 145, 110)
    expect(world.camera.rotation.set).toHaveBeenCalledWith(-0.03, -0.135, 0, 'YXZ')
    pointer(joystick, 'pointerdown', 9, 74, 74)
    pointer(joystick, 'pointermove', 9, 118, 30)
    expect(joystick.style.getPropertyValue('--joystick-x')).not.toBe('0px')
    expect(joystick.style.getPropertyValue('--joystick-y')).not.toBe('0px')
    // A second finger must not hijack the already active joystick.
    const x = joystick.style.getPropertyValue('--joystick-x')
    pointer(joystick, 'pointerdown', 10, 30, 130)
    expect(joystick.style.getPropertyValue('--joystick-x')).toBe(x)
    frames[0]!(1000)
    frames[1]!(1016)
    expect(world.player.position.x).toBeGreaterThan(0)
    expect(world.player.position.z).toBeLessThan(0)
    // Releasing the joystick must instantly stop walking and re-center the knob.
    pointer(window, 'pointerup', 9, 118, 30)
    expect(joystick.style.getPropertyValue('--joystick-x')).toBe('0px')
    expect(joystick.style.getPropertyValue('--joystick-y')).toBe('0px')
    const previous = { ...world.player.position }
    frames[2]!(1032)
    expect(world.player.position).toEqual(previous)
    // Gesture cancellation must also stop and reset movement.
    pointer(joystick, 'pointerdown', 11, 74, 74)
    pointer(joystick, 'pointermove', 11, 74, 10)
    pointer(joystick, 'pointercancel', 11, 74, 10)
    expect(joystick.style.getPropertyValue('--joystick-y')).toBe('0px')
    navigation.setImmersive(true)
    expect(controls.hidden).toBe(true)
    navigation.dispose()
  })
  it('déplace le rig réel en diagonale et arrête immédiatement le joystick au relâchement hors contrôle', () => {
    const { world, frames } = browserFixture(true)
    const joystick = document.getElementById('browser-movement-joystick') as HTMLButtonElement
    vi.spyOn(joystick, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 148, height: 148,
    } as DOMRect)
    const moveRig = vi.fn((x: number, z: number) => {
      world.player.position.x = x
      world.player.position.z = z
    })
    const navigation = new BrowserNavigation(world as never, () => 'home', () => false, 'Android Mobile', moveRig)
    const pointer = (target: EventTarget, type: string, pointerId: number, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, {
        pointerType: { value: 'touch' }, pointerId: { value: pointerId },
        button: { value: 0 }, clientX: { value: x }, clientY: { value: y },
      })
      target.dispatchEvent(event)
    }

    pointer(joystick, 'pointerdown', 42, 74, 74)
    pointer(joystick, 'pointermove', 42, 116, 32)
    expect(joystick.style.getPropertyValue('--joystick-x')).not.toBe('0px')
    expect(joystick.style.getPropertyValue('--joystick-y')).not.toBe('0px')
    frames[0]!(1000)
    frames[1]!(1016)
    expect(moveRig).toHaveBeenCalled()
    expect(world.player.position.x).toBeGreaterThan(0)
    expect(world.player.position.z).toBeLessThan(0)

    // A different finger cannot release the original pointer.
    pointer(window, 'pointerup', 43, 0, 0)
    expect(joystick.style.getPropertyValue('--joystick-x')).not.toBe('0px')
    pointer(window, 'pointerup', 42, 0, 0)
    expect(joystick.style.getPropertyValue('--joystick-x')).toBe('0px')
    expect(joystick.style.getPropertyValue('--joystick-y')).toBe('0px')
    const previous = { ...world.player.position }
    frames[2]!(1032)
    expect(world.player.position).toEqual(previous)

    pointer(joystick, 'pointerdown', 44, 74, 74)
    pointer(joystick, 'pointermove', 44, 74, 20)
    pointer(window, 'pointercancel', 44, 0, 0)
    expect(joystick.style.getPropertyValue('--joystick-y')).toBe('0px')
    navigation.dispose()
  })

  it('conserve ZQSD et les mêmes déplacements PC quand le joueur s’assoit ou se relève', () => {
    const { world, frames } = browserFixture()
    world.player.position.x = CHAIR_LAYOUT.spawn.x
    world.player.position.z = CHAIR_LAYOUT.spawn.z
    let seated = true
    const chair: { x: number; z: number } = { x: CHAIR_LAYOUT.spawn.x, z: CHAIR_LAYOUT.spawn.z }
    const moveRig = vi.fn((x: number, z: number) => {
      world.player.position.x = x
      world.player.position.z = z
      if (seated) { chair.x = x; chair.z = z }
    })
    const navigation = new BrowserNavigation(world as never, () => 'workshop', () => seated, 'Chrome Windows', moveRig)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }))
    frames[0]!(1000)
    frames[1]!(1016)
    expect(world.player.position.z).toBeGreaterThan(CHAIR_LAYOUT.spawn.z)
    expect(chair.z).toBeCloseTo(world.player.position.z)
    expect(moveRig).toHaveBeenCalledOnce()

    // Strafe and diagonals are handled by the same walking movement formula.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true }))
    frames[2]!(1032)
    expect(world.player.position.x).toBeGreaterThan(CHAIR_LAYOUT.spawn.x)
    expect(chair.x).toBeCloseTo(world.player.position.x)
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 's', bubbles: true }))
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'd', bubbles: true }))
    const seatedPosition = { ...world.player.position }
    frames[3]!(1048)
    expect(world.player.position).toEqual(seatedPosition)

    seated = false
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }))
    frames[4]!(1064)
    expect(world.player.position.z).toBeLessThan(seatedPosition.z)
    expect(chair.z).toBeCloseTo(seatedPosition.z)
    navigation.dispose()
  })

  it('conserve le joystick analogique et son arrêt instantané quand le joueur est assis sur mobile', () => {
    const { world, frames } = browserFixture(true)
    world.player.position.x = CHAIR_LAYOUT.spawn.x
    world.player.position.z = CHAIR_LAYOUT.spawn.z
    let seated = true
    const chair: { x: number; z: number } = { x: CHAIR_LAYOUT.spawn.x, z: CHAIR_LAYOUT.spawn.z }
    const moveRig = vi.fn((x: number, z: number) => {
      world.player.position.x = x
      world.player.position.z = z
      if (seated) { chair.x = x; chair.z = z }
    })
    const navigation = new BrowserNavigation(world as never, () => 'workshop', () => seated, 'Android Mobile', moveRig)
    const joystick = document.getElementById('browser-movement-joystick') as HTMLButtonElement
    vi.spyOn(joystick, 'getBoundingClientRect').mockReturnValue({
      left: 0, top: 0, width: 148, height: 148,
    } as DOMRect)
    const pointer = (target: EventTarget, type: string, id: number, x: number, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.defineProperties(event, {
        pointerType: { value: 'touch' }, pointerId: { value: id },
        button: { value: 0 }, clientX: { value: x }, clientY: { value: y },
      })
      target.dispatchEvent(event)
    }

    pointer(joystick, 'pointerdown', 31, 74, 74)
    pointer(joystick, 'pointermove', 31, 110, 105)
    frames[0]!(1000)
    frames[1]!(1016)
    expect(world.player.position.x).toBeGreaterThan(CHAIR_LAYOUT.spawn.x)
    expect(world.player.position.z).toBeGreaterThan(CHAIR_LAYOUT.spawn.z)
    expect(chair).toEqual({ x: world.player.position.x, z: world.player.position.z })
    pointer(window, 'pointerup', 31, 110, 105)
    const stopped = { ...world.player.position }
    frames[2]!(1032)
    expect(world.player.position).toEqual(stopped)

    seated = false
    pointer(joystick, 'pointerdown', 32, 74, 74)
    pointer(joystick, 'pointermove', 32, 110, 105)
    frames[3]!(1048)
    expect(world.player.position.x).toBeGreaterThan(stopped.x)
    expect(chair.x).toBeCloseTo(stopped.x)
    pointer(window, 'pointercancel', 32, 110, 105)
    navigation.dispose()
  })

})
