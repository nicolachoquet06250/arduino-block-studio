import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { finishAppLoading, remainingLoadingTime, showAppLoadingError } from '@/services/appLoading'

function addSplash(): HTMLElement {
  const splash = document.createElement('div')
  splash.id = 'app-loading'
  splash.innerHTML = '<p id="app-loading-status">Chargement</p><button id="app-loading-retry" hidden>Réessayer</button>'
  document.body.append(splash)
  return splash
}

describe('initial loading screen coordination', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
    delete (window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('calculates the minimum loading delay without showing fake progress', () => {
    expect(remainingLoadingTime(100, 100)).toBe(1000)
    expect(remainingLoadingTime(100, 350)).toBe(750)
    expect(remainingLoadingTime(100, 50)).toBe(1000)
  })

  it('adds no artificial waiting after startup already exceeds one second', () => {
    expect(remainingLoadingTime(100, 1100)).toBe(0)
    expect(remainingLoadingTime(100, 2300)).toBe(0)
  })

  it('keeps the overlay visible for one second even when the app boots immediately', async () => {
    const splash = addSplash()
    vi.spyOn(performance, 'now').mockReturnValue(100)
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete')
    ;(window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt = 100
    const done = finishAppLoading()
    await vi.advanceTimersByTimeAsync(999)
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await done
    expect(splash.classList.contains('app-loading--hidden')).toBe(true)
    expect(splash.getAttribute('aria-hidden')).toBe('true')
    await vi.advanceTimersByTimeAsync(250)
    expect(document.getElementById('app-loading')).toBeNull()
  })

  it('waits for the real window load event if resources exceed the minimum time', async () => {
    const splash = addSplash()
    vi.spyOn(performance, 'now').mockReturnValue(1200)
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    ;(window as Window & { __appLoadingStartedAt?: number }).__appLoadingStartedAt = 100
    const done = finishAppLoading()
    await vi.advanceTimersByTimeAsync(1100)
    expect(splash.classList.contains('app-loading--hidden')).toBe(false)
    window.dispatchEvent(new Event('load'))
    await done
    expect(splash.classList.contains('app-loading--hidden')).toBe(true)
  })

  it('shows a retry action if the application cannot initialize', () => {
    const splash = addSplash()
    showAppLoadingError()
    expect(splash.classList.contains('app-loading--error')).toBe(true)
    expect(splash.querySelector('#app-loading-status')?.textContent).toBe('Le chargement a échoué.')
    expect((splash.querySelector('#app-loading-retry') as HTMLButtonElement).hidden).toBe(false)
  })
})
