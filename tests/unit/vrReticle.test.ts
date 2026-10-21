import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isReticleTap, RETICLE_REACH_METERS, reticleState } from '../../vr/src/reticleState'

const read = (path: string) => readFileSync(resolve(path), 'utf8')

describe('réticule de sélection spatiale dans le navigateur VR', () => {
  it('ne s’anime que si une cible cliquable est à portée', () => {
    expect(reticleState(null)).toBe('idle')
    expect(reticleState(NaN)).toBe('idle')
    expect(reticleState(Infinity)).toBe('idle')
    expect(reticleState(-1)).toBe('idle')
    expect(reticleState(RETICLE_REACH_METERS + 0.01)).toBe('out-of-range')
    expect(reticleState(RETICLE_REACH_METERS)).toBe('ready')
    expect(reticleState(1.4)).toBe('ready')
  })

  it('sélectionne un tap court et jamais un glissement tactile ou une valeur invalide', () => {
    expect(isReticleTap(5, 5)).toBe(true)
    expect(isReticleTap(12, 0)).toBe(true)
    expect(isReticleTap(12.1, 0)).toBe(false)
    expect(isReticleTap(20, 20)).toBe(false)
    expect(isReticleTap(Infinity, 0)).toBe(false)
    expect(isReticleTap(NaN, 2)).toBe(false)
  })

  it('s’appuie sur les hitboxes IWSDK réelles et respecte le mode XR et la navigation FPS', () => {
    const spatial = read('vr/src/spatial.ts')
    const chair = read('vr/src/workshop/loadWorkshop.ts')
    const reticle = read('vr/src/browserReticle.ts')
    const main = read('vr/src/main.ts')
    expect(spatial).toContain('interactiveMeshes(): readonly Mesh[]')
    expect(spatial).toContain('this.interactive.push(background)')
    expect(chair).toContain('chairHitbox.userData.vrAction = onChairSelected')
    expect(reticle).toContain('this.raycaster.setFromCamera(this.centre, this.camera)')
    expect(reticle).toContain('this.raycaster.intersectObjects(targets, false)')
    expect(reticle).toContain("reticleState(hit?.distance ?? null) !== 'ready'")
    expect(reticle).toContain("document.pointerLockElement !== this.canvas")
    expect(reticle).toContain('start.moved')
    expect(reticle).toContain('this.indicator.hidden = this.headset || immersive')
    expect(main).toContain('new BrowserReticle(')
    expect(main).toContain('...canvas.interactiveMeshes()')
    expect(main).toContain('workshopModel?.chairHitbox')
    expect(main).toContain('browserReticle.setImmersive(headsetBrowser && immersed)')
    expect(main).toContain('browserReticle.dispose()')
  })

  it('affiche un anneau central non cliquable, animé avec prise en compte du mouvement réduit', () => {
    const html = read('vr/index.html')
    const css = read('vr/src/style.css')
    expect(html).toContain('id="browser-reticle"')
    expect(html).toContain('data-state="idle"')
    expect(html).toContain('aria-hidden="true" hidden')
    expect(css).toContain('left: 50%')
    expect(css).toContain('top: 50%')
    expect(css).toContain('pointer-events: none')
    expect(css).toContain('.browser-reticle[data-state="ready"]')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('html.vr-native-headset .browser-reticle')
  })
})
