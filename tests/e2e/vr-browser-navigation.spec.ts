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
  // Verify exactly one active render surface while the scene is initialized.
  // Re-querying it after all HUD checks may hang on CI software-GPU teardown.
  await expect(canvas).toBeVisible({ timeout: 90_000 })
  await expect(page.locator('#scene-container canvas')).toHaveCount(1)
  await expect(page.locator('#app-loading')).toHaveClass(/app-loading--hidden/, { timeout: 90_000 })
  await expect(page.locator('#enter-vr')).toBeHidden()

  // Verify the real production HUD on every browser viewport without
  // synthetic WebGL pointer gestures (unstable with software rendering).
  const reticle = page.locator('#browser-reticle')
  await expect(reticle).toBeVisible()
  await expect(reticle).toHaveAttribute('data-state', /^(idle|out-of-range|ready)$/)
  const centre = await reticle.evaluate(element => {
    const box = element.getBoundingClientRect()
    return {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      pointerEvents: getComputedStyle(element).pointerEvents,
    }
  })
  expect(centre.x).toBeCloseTo(page.viewportSize()!.width / 2, 0)
  expect(centre.y).toBeCloseTo(page.viewportSize()!.height / 2, 0)
  expect(centre.pointerEvents).toBe('none')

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

  const chairToggle = page.locator('#browser-chair-toggle')
  await expect(chairToggle).toBeVisible()
  await expect(chairToggle).toHaveText('S’asseoir sur la chaise')
  // Keep the real FBX/IWSDK smoke test focused on scene readiness. Polling
  // repeated clicks under software WebGL on GitHub runners can stall Chromium
  // even when the DOM already shows the correct seated/standing state.
  // The exact chair click/label/visibility transitions are verified in the
  // deterministic DOM regression test (vrBrowserNavigation.test.ts).

})
