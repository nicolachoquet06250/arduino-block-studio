import { expect, test } from '@playwright/test'

// Full IWSDK + FBX WebGL rendering is exercised here on all viewport profiles.
// Input behavior (pointer lock, keyboard, touch look, analog displacement,
// multi-touch ownership, release/cancel and movement of the player rig) is
// exercised against BrowserNavigation with a deterministic frame clock in
// tests/unit/vrBrowserNavigation.test.ts. Synthetic pointer sequences inside
// the software-rendered WebGL scene can starve Chromium's event loop on CI.
test.use({ trace: 'off', screenshot: 'off' })

test('charge la scène VR et affiche les contrôles adaptés sur PC, tablette et mobile', async ({ page }) => {
  test.setTimeout(120_000)

  await page.goto('./vr/', { waitUntil: 'domcontentloaded' })

  const canvas = page.locator('#scene-container canvas').first()
  await expect(canvas).toBeVisible({ timeout: 90_000 })
  await expect(page.locator('#app-loading')).toHaveClass(/app-loading--hidden/, { timeout: 90_000 })
  await expect(page.locator('#enter-vr')).toBeHidden()

  // PC/mobile now have an accessible chair action, independent from XR rays.
  // Exercise it in the mounted scene without synthesizing WebGL pointer drags.
  const seatButton = page.locator('#browser-chair-action')
  await expect(seatButton).toBeVisible()
  await expect(seatButton).toHaveAttribute('aria-pressed', 'false')
  await seatButton.evaluate(element => (element as HTMLButtonElement).click())
  await expect(seatButton).toHaveAttribute('aria-pressed', 'true')
  await expect(seatButton).toContainText('Se lever')
  await seatButton.evaluate(element => (element as HTMLButtonElement).click())
  await expect(seatButton).toHaveAttribute('aria-pressed', 'false')

  const touchControls = page.locator('#browser-touch-controls')
  const joystick = page.locator('#browser-movement-joystick')
  const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches)

  if (coarse) {
    await expect(touchControls).toBeVisible()
    await expect(joystick).toBeVisible()
    await expect(page.locator('#browser-touch-controls [data-move]')).toHaveCount(0)
  } else {
    await expect(touchControls).toBeHidden()
    await expect(joystick).toBeHidden()
  }

  await expect(canvas).toHaveCount(1)
})
