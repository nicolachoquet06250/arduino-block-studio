import { expect, type Locator, type Page } from '@playwright/test'

export const paletteToggle = (page: Page) => page.getByRole('button', { name: 'Afficher la palette de blocs' })
export const inspectorToggle = (page: Page) => page.getByRole('button', { name: 'Afficher le simulateur et le code' })
export const paletteBlock = (page: Page, key: string) => page.locator(`[data-palette-key="${key}"]`)
export const cards = (page: Page) => page.locator('[data-block-id]')
export const card = (page: Page, title: string) => page.locator('[data-block-id]').filter({ has: page.locator('span').getByText(title, { exact: true }) }).first()
export async function openPalette(page: Page) {
  const desktopToggle = page.getByRole('button', { name: 'Déplier le panneau Palette' })
  if (await desktopToggle.isVisible()) await desktopToggle.click()
  const toggle = paletteToggle(page)
  if (await toggle.isVisible() && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
}
export async function openInspector(page: Page) {
  const toggle = inspectorToggle(page)
  if (await toggle.isVisible() && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
}
/** Retrouve un bloc par la recherche globale, sans présélection de catégorie. */
export async function showPaletteBlock(page: Page, key: string): Promise<Locator> {
  await openPalette(page)
  await page.getByRole('searchbox', { name: 'Rechercher un bloc' }).fill(key)
  const block = paletteBlock(page, key)
  await expect(block).toBeVisible()
  return block
}
export async function addBlock(page: Page, key: string) {
  await (await showPaletteBlock(page, key)).click()
}
export async function clearWorkspace(page: Page) {
  await page.locator('[data-trash-trigger]').click()
  await expect(cards(page)).toHaveCount(0)
}
export async function openCodeTab(page: Page) {
  await openInspector(page)
  await page.locator('#tab-btn-code').click()
}

/** Chromium native touch input rather than HTML5 DnD or synthesized mouse events. */
export async function touchDrag(page: Page, source: Locator, target: Locator, opts: {
  toX?: number
  toY?: number
  beforeRelease?: () => Promise<void>
} = {}) {
  await source.scrollIntoViewIfNeeded()
  const s = await source.boundingBox()
  const d = await target.boundingBox()
  if (!s || !d) throw Error('Cannot drag: source or destination has no visible bounds')
  const startX = s.x + Math.min(s.width / 2, 24)
  const startY = s.y + Math.min(s.height / 2, 22)
  const endX = opts.toX ?? d.x + Math.min(d.width * 0.75, d.width - 8)
  const endY = opts.toY ?? d.y + Math.min(d.height / 2, d.height - 8)
  const client = await page.context().newCDPSession(page)
  try {
    await client.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{ x:startX, y:startY }] })
    // The finger must remain stationary for >1 second before any drag movement.
    await page.waitForTimeout(1100)
    await client.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{ x:startX + 12, y:startY + 12 }] })
    await page.waitForTimeout(130)
    for (let i=1; i<=10; i++) {
      const t=i/10
      await client.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{
        x:startX + 12 + (endX - startX - 12)*t,
        y:startY + 12 + (endY - startY - 12)*t,
      }] })
      await page.waitForTimeout(20)
    }
    await page.waitForTimeout(50)
    await opts.beforeRelease?.()
    await client.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] })
  } finally { await client.detach() }
}

/**
 * Connexion dev par l'API (cookies partagés avec le contexte navigateur).
 * Déconnecté = mode démo (compilation/téléversement désactivés, demande
 * Nicolas 2026-12-17) : les specs qui compilent/téléversent/importent
 * doivent être connectées avec un plan qui l'autorise (Marie = Maker).
 */
export async function loginDev(page: Page, email = 'marie@exemple.fr', label = 'Maker') {
  const response = await page.request.post('api/auth/login', {
    data: { email, password: `${label}!${2026}` },
  })
  expect(response.ok(), `connexion dev ${email}`).toBeTruthy()
}
