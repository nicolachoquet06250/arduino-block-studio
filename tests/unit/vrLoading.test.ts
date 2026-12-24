import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { VrSceneLoading } from '../../vr/src/loading'

function addSplash(): HTMLElement {
  const splash = document.createElement('div')
  splash.id = 'app-loading'
  splash.innerHTML = `
    <p id="app-loading-status">Initialisation…</p>
    <button id="app-loading-retry" type="button" hidden>Réessayer</button>
  `
  document.body.append(splash)
  return splash
}

describe('loader de l’atelier VR et du FBX', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete')
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      window.setTimeout(() => callback(0), 16))
    ;(window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt = 100
  })
  afterEach(() => {
    document.body.innerHTML = ''
    delete (window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('affiche le vrai splash dès le HTML, avant le lancement IWSDK', () => {
    const html = readFileSync(resolve('vr/index.html'), 'utf8')
    expect(html).toContain('id="app-loading"')
    expect(html).toContain('Arduino <span class="app-loading__accent">Block</span>')
    expect(html).not.toContain('ICARE')
    expect(html).toContain('src="%BASE_URL%brand/pictogramme.webp"')
    expect(html).toContain('class="app-loading__studio">Studio VR</div>')
    expect(html).toContain("Chargement d'Arduino Block Studio VR")
    expect(html).not.toContain('<svg class="app-loading__icon"')
    const editorHtml = readFileSync(resolve('app/spa-loading-template.html'), 'utf8')
    expect(editorHtml).toContain('class="app-loading__studio">Studio</div>')
    expect(editorHtml).not.toContain('class="app-loading__studio">Studio VR</div>')
    expect(readFileSync(resolve('vr/public/brand/pictogramme.webp')).byteLength).toBeGreaterThan(0)
    expect(html).toContain('app-loading__progress')
    expect(html).toContain('id="app-loading-status"')
    expect(html.indexOf('id="app-loading"')).toBeLessThan(html.indexOf('src="/src/main.ts"'))
    expect(html).toContain('window.__appLoadingStartedAt = performance.now()')
  })

  it('reste visible tant que la scène/FBX se charge et pendant le premier rendu', async () => {
    const splash = addSplash()
    vi.spyOn(performance, 'now').mockReturnValue(200)
    const loader = new VrSceneLoading(splash)
    loader.begin('Chargement du modèle 3D de l’atelier…')
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    expect(splash.querySelector('#app-loading-status')?.textContent).toContain('modèle 3D')

    const done = loader.finish()
    await vi.advanceTimersByTimeAsync(899)
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await done
    expect(splash.classList.contains('app-loading--hidden')).toBe(true)
    expect(splash.getAttribute('aria-hidden')).toBe('true')
  })

  it('réaffiche le loader lors de la réouverture du workshop, même depuis le cache', async () => {
    const splash = addSplash()
    vi.spyOn(performance, 'now').mockReturnValue(1500)
    const loader = new VrSceneLoading(splash)
    loader.begin()
    const first = loader.finish()
    await vi.advanceTimersByTimeAsync(40)
    await first
    expect(splash.classList.contains('app-loading--hidden')).toBe(true)

    loader.begin('Préparation du nouveau projet…')
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    expect(splash.getAttribute('aria-hidden')).toBeNull()
    const second = loader.finish()
    await vi.advanceTimersByTimeAsync(40)
    await second
    expect(splash.classList.contains('app-loading--hidden')).toBe(true)
    expect(document.getElementById('app-loading')).toBe(splash)
  })

  it('conserve le loader et affiche une action Réessayer si le FBX échoue', async () => {
    const splash = addSplash()
    vi.spyOn(performance, 'now').mockReturnValue(1500)
    const loader = new VrSceneLoading(splash)
    loader.begin()
    const pending = loader.finish()
    loader.fail(new Error('Atelier_Electronique.fbx introuvable'))
    await vi.advanceTimersByTimeAsync(50)
    await pending
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    expect(splash.classList.contains('app-loading--error')).toBe(true)
    expect(splash.querySelector('#app-loading-status')?.textContent).toContain('Atelier_Electronique.fbx')
    expect((splash.querySelector('#app-loading-retry') as HTMLButtonElement).hidden).toBe(false)
  })

  it('n’autorise pas un ancien chargement à masquer un nouveau', async () => {
    const splash = addSplash()
    vi.spyOn(performance, 'now').mockReturnValue(1500)
    const loader = new VrSceneLoading(splash)
    loader.begin()
    const obsolete = loader.finish()
    loader.begin('Nouvelle scène immersive…')
    await vi.advanceTimersByTimeAsync(50)
    await obsolete
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    expect(splash.querySelector('#app-loading-status')?.textContent).toBe('Nouvelle scène immersive…')
  })

  it('masque seulement après chargement du niveau, FBX, textures et rendu', () => {
    const runtime = readFileSync(resolve('vr/src/main.ts'), 'utf8')
    const fbx = readFileSync(resolve('vr/src/workshop/loadWorkshop.ts'), 'utf8')
    expect(runtime).toContain("vrLoader.begin('Préparation de la scène immersive…')")
    expect(runtime).toContain('workshopModel = await workshopLoad')
    expect(runtime).toContain('workshopModel.setVisible(true)')
    expect(runtime).toContain('if (next === \'workshop\' && workshopReady) await vrLoader.finish()')
    expect(runtime).toContain('vrLoader.fail(error)')
    expect(fbx).toContain('const manager = new LoadingManager()')
    expect(fbx).toContain('assetsReady')
    expect(fbx).toContain('new FBXLoader(manager).loadAsync(FBX_URL)')
  })
})
