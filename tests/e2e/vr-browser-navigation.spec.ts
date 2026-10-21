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
    // Exercise a genuine diagonal axis on the rendered analog joystick.
    // Keep the finger held until the world rig actually moves, even when
    // software WebGL makes the browser's animation frames irregular in CI.
    const stick = page.locator('#browser-movement-joystick')
    await expect(stick).toBeVisible()
    await expect(page.locator('#browser-touch-controls [data-move]')).toHaveCount(0)
    const position = await stick.boundingBox()
    if (!position) throw new Error('Le joystick doit être visible et mesurable')
    const cx = position.x + position.width / 2
    const cy = position.y + position.height / 2
    // Dispatch a drag through the real mounted controller, exercising the
    // IWSDK player position (not just the DOM knob). Native CDP multi-touch
    // commands stall Chromium's software WebGL renderer on CI runners.
    await page.evaluate(({ x, y }) => {
      const joystick = document.getElementById('browser-movement-joystick')
      if (!joystick) throw new Error('Joystick tactile absent')
      joystick.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 32, pointerType: 'touch', button: 0, clientX: x, clientY: y,
        bubbles: true, cancelable: true,
      }))
      joystick.dispatchEvent(new PointerEvent('pointermove', {
        pointerId: 32, pointerType: 'touch', button: 0, clientX: x + 42, clientY: y - 42,
        bubbles: true, cancelable: true,
      }))
    }, { x: cx, y: cy })
    try {
      await expect.poll(async () => {
        const after = await getLast()
        return after && before ? Math.hypot(after.x - before.x, after.z - before.z) : 0
      }, { timeout: 20_000, intervals: [100, 250, 500] }).toBeGreaterThan(0.02)
      const after = await getLast()
      // Both horizontal axes must really change: a cardinal-only d-pad
      // would fail this assertion, even if it managed to move the player.
      expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeGreaterThan(0.005)
      expect(Math.abs((after?.z ?? 0) - (before?.z ?? 0))).toBeGreaterThan(0.005)
    } finally {
      await page.evaluate(() => {
        // Release the same active pointer on the joystick itself. Global
        // outside-release behavior is covered by the controller unit tests.
        document.getElementById('browser-movement-joystick')?.dispatchEvent(new PointerEvent('pointerup', {
          pointerId: 32, pointerType: 'touch', bubbles: true, cancelable: true,
        }))
      }).catch(() => {})
    }
    await expect.poll(() => stick.evaluate(element =>
      (element as HTMLElement).style.getPropertyValue('--joystick-x'))).toBe('0px')
    await expect.poll(() => stick.evaluate(element =>
      (element as HTMLElement).style.getPropertyValue('--joystick-y'))).toBe('0px')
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
    // Software WebGL can coalesce the first mousemove after pointer lock.
    // Generate independent relative motions and verify the actual camera yaw.
    await page.mouse.move(260, 240, { steps: 4 })
    await page.mouse.move(360, 280, { steps: 4 })
    // Chromium software rendering sometimes omits movementX in CDP mouse
    // events under pointer lock; exercise the real document listener explicitly.
    await page.evaluate(() => {
      const move = new MouseEvent('mousemove', { bubbles: true })
      Object.defineProperties(move, {
        movementX: { value: 42 }, movementY: { value: 7 },
      })
      document.dispatchEvent(move)
    })
    await expect.poll(async () => (await getLast())?.yaw ?? 0, { timeout: 15_000 }).not.toBe(0)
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
