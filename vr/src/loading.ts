import { MIN_LOADING_SCREEN_MS, remainingLoadingTime } from '@/services/appLoading'

/**
 * The VR entrypoint uses the SAME splash styling/minimum duration as the 2D
 * editor, but keeps its DOM node for later project/scene transitions.
 *
 * A Vite bundle loading successfully is not enough: the overlay must remain
 * until IWSDK has loaded the level, the FBX is parsed and shown, and the first
 * render frame has had an opportunity to run.
 */
export class VrSceneLoading {
  private generation = 0
  private startedAt: number
  private initialScreen = true
  private failed = false

  constructor(private readonly splash: HTMLElement | null = document.getElementById('app-loading')) {
    this.startedAt = (window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt ?? performance.now()
    const retry = this.splash?.querySelector<HTMLButtonElement>('#app-loading-retry')
    if (retry) retry.addEventListener('click', () => window.location.reload())
  }

  begin(status = 'Chargement de l’atelier 3D…'): void {
    this.generation += 1
    this.failed = false
    if (!this.initialScreen) this.startedAt = performance.now() - MIN_LOADING_SCREEN_MS

    this.splash?.classList.remove('app-loading--hidden', 'app-loading--error')
    this.splash?.removeAttribute('aria-hidden')
    const retry = this.splash?.querySelector<HTMLButtonElement>('#app-loading-retry')
    if (retry) retry.hidden = true
    this.setStatus(status)
  }

  setStatus(status: string): void {
    if (this.failed) return
    const text = this.splash?.querySelector<HTMLElement>('#app-loading-status')
    if (text) text.textContent = status
  }

  fail(error: unknown): void {
    // Invalidate a pending finish() so it cannot hide an error message.
    this.generation += 1
    this.failed = true
    this.splash?.classList.remove('app-loading--hidden')
    this.splash?.classList.add('app-loading--error')
    this.splash?.removeAttribute('aria-hidden')
    const description = error instanceof Error ? error.message : String(error)
    const status = this.splash?.querySelector<HTMLElement>('#app-loading-status')
    if (status) status.textContent = `Impossible de charger l’atelier 3D : ${description}`
    const retry = this.splash?.querySelector<HTMLButtonElement>('#app-loading-retry')
    if (retry) retry.hidden = false
  }

  async finish(): Promise<void> {
    const currentGeneration = this.generation

    // The HTML overlay starts before the module is fetched, so preserve the
    // application's familiar minimum display time without fake % progress.
    const remaining = this.initialScreen
      ? remainingLoadingTime(this.startedAt, performance.now()) : 0

    await Promise.all([
      new Promise<void>(resolve => window.setTimeout(resolve, remaining)),
      document.fonts?.ready ?? Promise.resolve(),
      this.waitUntilWindowLoaded(),
      this.waitForRenderedFrame(),
    ])

    // A later scene load or failure always takes precedence over this finish.
    if (currentGeneration !== this.generation || this.failed) return
    this.splash?.classList.add('app-loading--hidden')
    this.splash?.setAttribute('aria-hidden', 'true')
    this.initialScreen = false
    // Unlike the 2D splash, do not remove this element: returning from the
    // projects library can start another asynchronous FBX scene transition.
  }

  private waitUntilWindowLoaded(): Promise<void> {
    if (document.readyState === 'complete') return Promise.resolve()
    return new Promise(resolve => window.addEventListener('load', () => resolve(), { once: true }))
  }

  private waitForRenderedFrame(): Promise<void> {
    if (document.visibilityState === 'hidden') return Promise.resolve()
    return new Promise(resolve => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve())
      })
    })
  }
}
