import { expect, test } from '@playwright/test'

type NavigationSnapshot = { yaw: number; pitch: number; x: number; z: number }

// Capturing WebGL screenshots on every trace frame stalls software GPUs in CI.
test.use({ trace: 'off', screenshot: 'off' })

test('permet la navigation réelle dans la scène VR publiée sur PC et mobile', async ({ page }) => {
  test.setTimeout(120_000)

  await page.addInitScript(() => {
    const target = window as Window & { __vrNavEvents?: NavigationSnapshot[] }
    target.__vrNavEvents = []
    document.addEventListener('vr:navigation', (event: Event) => {
      target.__vrNavEvents?.push((event as CustomEvent<NavigationSnapshot>).detail)
    })
  })

  await page.goto('./vr/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#enter-vr')).toBeHidden()
  const canvas = page.locator('#scene-container canvas').first()
  await expect(canvas).toBeVisible({ timeout: 90_000 })
  await expect(page.locator('#app-loading')).toHaveClass(/app-loading--hidden/, { timeout: 90_000 })
  await expect(page.locator('#enter-vr')).toBeHidden()

  const getLast = () => page.evaluate(() =>
    (window as Window & { __vrNavEvents?: NavigationSnapshot[] }).__vrNavEvents?.at(-1) ?? null)
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)

  if (coarse) {
    await expect(page.locator('#browser-touch-controls')).toBeVisible()
    // Real browser, real controller and rAF; emulate a finger drag on the canvas.
    await page.evaluate(() => {
      const element = document.querySelector('#scene-container canvas') ??
        document.getElementById('scene-container')
      if (!element) throw new Error('La surface 3D est absente')
      element.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 31, pointerType: 'touch', clientX: 400, clientY: 300, bubbles: true, cancelable: true,
      }))
      element.dispatchEvent(new PointerEvent('pointermove', {
        pointerId: 31, pointerType: 'touch', clientX: 470, clientY: 315, bubbles: true, cancelable: true,
      }))
      element.dispatchEvent(new PointerEvent('pointerup', {
        pointerId: 31, pointerType: 'touch', bubbles: true,
      }))
    })
    await expect.poll(async () => (await getLast())?.yaw ?? 0, { timeout: 15_000 }).not.toBe(0)
    const before = await getLast()
    // A fixed 300 ms press is not enough when the software WebGL renderer
    // monopolizes Chromium's main thread (notably tablet emulation in CI).
    // Hold the touch until the *real player position* changes, then release it.
    // This still fails if the control never produces an actual displacement.
    const buttonSelector = '#browser-touch-controls [data-move="arrowup"]'
    await page.evaluate(selector => {
      const button = document.querySelector<HTMLButtonElement>(selector)
      if (!button) throw new Error('La commande tactile « Avancer » manque au rendu VR')
      button.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 32, pointerType: 'touch', bubbles: true, cancelable: true,
      }))
    }, buttonSelector)
    try {
      await expect.poll(async () => {
        const after = await getLast()
        return after && before ? Math.hypot(after.x - before.x, after.z - before.z) : 0
      }, { timeout: 20_000, intervals: [100, 250, 500] }).toBeGreaterThan(0.02)
    } finally {
      await page.evaluate(selector => {
        document.querySelector(selector)?.dispatchEvent(new PointerEvent('pointerup', {
          pointerId: 32, pointerType: 'touch', bubbles: true, cancelable: true,
        }))
      }, buttonSelector).catch(() => {})
    }
  } else {
    await expect(page.locator('#browser-touch-controls')).toBeHidden()
    // A real click must request browser Pointer Lock on the rendered canvas.
    // The top-left portion is occupied by the application help card.
    // The WebGL canvas changes its rect during IWSDK render frames, so a
    // locator click can wait forever for "stable". A real mouse click on the
    // unobstructed viewport exercises native pointer lock without that wait.
    await page.mouse.click(900, 600)
    await expect.poll(() => page.evaluate(() =>
      document.pointerLockElement?.tagName ?? '')).toBe('CANVAS')
    await page.mouse.move(260, 240)
    await expect.poll(async () => (await getLast())?.yaw ?? 0).not.toBe(0)
    const before = await getLast()
    await page.keyboard.down('z')
    try {
      await expect.poll(async () => {
        const after = await getLast()
        return after && before ? Math.hypot(after.x - before.x, after.z - before.z) : 0
      }, { timeout: 20_000, intervals: [100, 250, 500] }).toBeGreaterThan(0.02)
    } finally {
      await page.keyboard.up('z').catch(() => {})
    }
    await page.keyboard.press('Escape')
    // Pointer Lock must actually be released, not immediately reacquired by
    // the SDK click pipeline. A separate new press is required to lock again.
    await expect.poll(() => page.evaluate(() =>
      document.pointerLockElement === null)).toBe(true)
  }
})
