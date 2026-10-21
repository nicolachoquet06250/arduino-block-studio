import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

describe('rendu WebXR natif sur casque', () => {
  it('ne masque jamais les conteneurs arbitraires ajoutés par le runtime XR', () => {
    const html = read('vr/index.html')
    const css = read('vr/src/style.css')
    expect(html).not.toMatch(/div:last-of-type\s*\{\s*display:\s*none/)
    expect(css).not.toMatch(/div:last-of-type\s*\{\s*display:\s*none/)
    expect(html).toContain('#scene-container { display: block; }')
    expect(html).toContain('#VRButton,')
  })

  it('n’utilise pas la passe de réfraction multi-rendu du verre en stéréoscopie', () => {
    const workshop = read('vr/src/workshop/loadWorkshop.ts')
    expect(workshop).toContain('new MeshStandardMaterial({')
    expect(workshop).not.toMatch(/\btransmission:\s*(?!0(?:[,.]|\s))\d/)
    expect(workshop).toContain('transparent: true')
    expect(workshop).toContain('depthWrite: false')
  })

  it('limite la résolution du framebuffer XR sans modifier le renderer PC/mobile', () => {
    const main = read('vr/src/main.ts')
    expect(main).toMatch(/if \(headsetBrowser\)\s*\{[\s\S]*?world\.renderer\.xr\.setFramebufferScaleFactor\(0\.8\)/)
    expect(main).toContain('world.launchXR()')
    expect(main).not.toContain('world.renderer.setAnimationLoop(')
  })
})
