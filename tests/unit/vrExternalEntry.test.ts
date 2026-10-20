// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { hideExternalVrEntryButtons } from '../../vr/src/externalVrEntry'

describe('point d’entrée WebXR dans la carte VR', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <aside id="vr-help">
        <button id="enter-vr">Entrer en VR</button>
        <button id="open-editor">Éditeur 2D complet</button>
      </aside>
      <div id="app-loading"><button id="app-loading-retry">Réessayer</button></div>
      <div id="scene-container"></div>
    `
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('masque le bouton Enter VR central injecté sans masquer celui de la carte', () => {
    const sdkButton = document.createElement('button')
    sdkButton.id = 'VRButton'
    sdkButton.textContent = 'ENTER VR'
    document.body.append(sdkButton)

    const click = vi.fn()
    const inCard = document.getElementById('enter-vr') as HTMLButtonElement
    inCard.addEventListener('click', click)
    const stop = hideExternalVrEntryButtons()

    expect(sdkButton.hidden).toBe(true)
    expect(sdkButton.classList.contains('vr-external-entry--hidden')).toBe(true)
    expect(sdkButton.getAttribute('aria-hidden')).toBe('true')
    expect(sdkButton.getAttribute('tabindex')).toBe('-1')
    expect(inCard.hidden).toBe(false)
    inCard.click()
    expect(click).toHaveBeenCalledOnce()
    expect((document.getElementById('open-editor') as HTMLButtonElement).hidden).toBe(false)
    stop()
  })

  it('masque un second bouton Enter VR ajouté après le chargement de la scène', async () => {
    const stop = hideExternalVrEntryButtons()
    const injected = document.createElement('button')
    injected.textContent = 'Enter VR'
    document.getElementById('scene-container')!.append(injected)
    await Promise.resolve()

    expect(injected.hidden).toBe(true)
    expect(injected.classList.contains('vr-external-entry--hidden')).toBe(true)
    stop()
  })

  it('ne masque ni le bouton de la carte ni les actions WebXR non équivalentes', async () => {
    const stop = hideExternalVrEntryButtons()
    const inCard = document.getElementById('enter-vr') as HTMLButtonElement
    inCard.textContent = 'Enter VR'
    const unrelated = document.createElement('button')
    unrelated.textContent = 'Enter VR settings'
    const exit = document.createElement('button')
    exit.textContent = 'Exit VR'
    document.body.append(unrelated, exit)
    await Promise.resolve()

    expect(inCard.hidden).toBe(false)
    expect(unrelated.hidden).toBe(false)
    expect(exit.hidden).toBe(false)
    stop()
  })


  it('applique le CSS global aux derniers div sans masquer la scène, les actions et le loader', () => {
    const html = readFileSync(resolve('vr/index.html'), 'utf8')
    const criticalCss = html.match(/<style>([\\s\\S]*?)<\\/style>/)?.[1]
    expect(criticalCss).toBeDefined()
    expect(criticalCss).toMatch(/div:last-of-type\\s*\\{\\s*display:\\s*none;\\s*\\}/)

    const style = document.createElement('style')
    style.textContent = criticalCss!
    document.head.append(style)
    try {
      const scene = document.getElementById('scene-container')!
      const actions = document.createElement('div')
      actions.className = 'vr-actions'
      document.getElementById('vr-help')!.append(actions)
      const progress = document.createElement('div')
      progress.className = 'app-loading__progress'
      document.getElementById('app-loading')!.append(progress)
      const injected = document.createElement('div')
      injected.id = 'sdk-injected-wrapper'
      document.body.append(injected)

      expect(getComputedStyle(injected).display).toBe('none')
      expect(getComputedStyle(scene).display).toBe('block')
      expect(getComputedStyle(actions).display).toBe('flex')
      expect(getComputedStyle(progress).display).toBe('block')
      injected.remove()
      // #scene-container becomes the last div in body after removal.
      expect(getComputedStyle(scene).display).toBe('block')
    } finally {
      style.remove()
    }
  })

  it('conserve le contrôle XR officiel et cache visuellement les boutons résiduels', () => {
    const html = readFileSync(resolve('vr/index.html'), 'utf8')
    const main = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    const css = readFileSync(resolve('vr/src/style.css'), 'utf8')
    expect(html).toContain('id="enter-vr"')
    expect(main).toContain('hideExternalVrEntryButtons()')
    expect(main).toContain('stopExternalVrEntryCleanup()')
    expect(main).toContain('world.launchXR()')
    expect(main).toContain('world.exitXR()')
    expect(css).toContain('#VRButton,')
    expect(css).toContain('#scene-container > button,')
    expect(css).toContain('button[aria-label="Enter VR"]:not(#enter-vr)')
    expect(css).toContain('button[title="Enter VR"]:not(#enter-vr)')
    // These rules are available before the runtime/CSS bundle loads.
    expect(html).toContain('#VRButton,')
    expect(html).toContain('#scene-container > button,')
    expect(html).toContain('button[aria-label="Enter VR"]:not(#enter-vr)')
    expect(html).toContain('button[title="Enter VR"]:not(#enter-vr)')
    expect(css).toContain('.vr-external-entry--hidden')
  })
})
