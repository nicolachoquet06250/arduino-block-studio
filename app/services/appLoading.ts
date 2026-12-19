/** Minimum visible time for the initial HTML loading screen. */
export const MIN_LOADING_SCREEN_MS = 1000

/** The timer starts as soon as the splash markup has been parsed, before Vue loads. */
export function remainingLoadingTime(startedAt: number, now: number): number {
  return Math.max(0, MIN_LOADING_SCREEN_MS - Math.max(0, now - startedAt))
}

function waitForWindowLoad(): Promise<void> {
  if (document.readyState === 'complete') return Promise.resolve()
  return new Promise(resolve => window.addEventListener('load', () => resolve(), { once: true }))
}

/** Hide the splash only once Vue is mounted, resources are loaded and 1000 ms have elapsed. */
export async function finishAppLoading(): Promise<void> {
  const splash = document.getElementById('app-loading')
  if (!splash) return
  const startedAt = (window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt ?? performance.now()
  const remaining = remainingLoadingTime(startedAt, performance.now())

  await Promise.all([
    waitForWindowLoad(),
    document.fonts?.ready ?? Promise.resolve(),
    new Promise<void>(resolve => window.setTimeout(resolve, remaining)),
  ])

  splash.classList.add('app-loading--hidden')
  splash.setAttribute('aria-hidden', 'true')
  window.setTimeout(() => splash.remove(), 250)
}

/** Report an initialization failure instead of leaving an endlessly moving progress bar. */
export function showAppLoadingError(): void {
  const splash = document.getElementById('app-loading')
  if (!splash) return
  splash.classList.add('app-loading--error')
  const status = splash.querySelector<HTMLElement>('#app-loading-status')
  if (status) status.textContent = 'Le chargement a échoué.'
  const retry = splash.querySelector<HTMLButtonElement>('#app-loading-retry')
  if (retry) {
    retry.hidden = false
    retry.addEventListener('click', () => window.location.reload(), { once: true })
  }
}
