import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'

// Point CAPTURE_BASE_URL at an existing Nuxt preview, or serve the local build.
const port = process.env.CAPTURE_PORT || '4173'
const base = new URL('/editor/', process.env.CAPTURE_BASE_URL || 'http://127.0.0.1:' + port)
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH ||
  (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const root = 'docs/blocks'
const manifest = JSON.parse(readFileSync('scripts/block-doc-paths.json', 'utf8'))
const filterKeys = new Set((process.env.CAPTURE_KEYS ?? '').split(',').filter(Boolean))
const blockSpecs = Object.entries(manifest.blocks).map(([key, info]) => {
  const markdownPath = join(root, info.path)
  const imageDir = join(dirname(markdownPath), 'images')
  const markdown = readFileSync(markdownPath, 'utf8')
  const variants = [...markdown.matchAll(/!\[Bloc [^\]]+ en mode [^\]]+\]\(images\/([^)]+\.png)\)/g)]
    .map(match => ({ file: match[1], mode: match[1].slice(key.length + 1, -4) }))
  if (!variants.length) throw new Error('No mode images declared for ' + key)
  return { key, variants, imageDir }
})
if (blockSpecs.length !== 75) throw new Error('Expected 75 block documentation pages')
const server = process.env.CAPTURE_BASE_URL ? null : spawn(process.execPath, ['.output/server/index.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, HOST: '127.0.0.1', PORT: port, NUXT_AUTH_DEV_MODE: 'true' },
})
async function waitForPreview() {
  for (let i = 0; i < 100; i++) {
    if (server && server.exitCode !== null) throw new Error('Nuxt preview terminated early')
    try {
      const result = await fetch(base, { signal: AbortSignal.timeout(1000) })
      if (result.ok) return
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 300))
  }
  throw new Error('Nuxt preview did not start')
}
const pauseAnimations = { animations: 'disabled', caret: 'hide', timeout: 20_000 }
const screenshot = async (locator, filePath) => {
  mkdirSync(dirname(filePath), { recursive: true })
  await locator.scrollIntoViewIfNeeded()
  if (await locator.getAttribute('data-block-id')) {
    // The puzzle connector is painted below the DOM box by a pseudo-element.
    const extra = await locator.getAttribute('data-piece') === 'expression' ? 1 : 11
    const box = await locator.boundingBox()
    if (!box) throw new Error('Missing block for ' + filePath)
    await locator.page().screenshot({ path: filePath, clip: { ...box, height: box.height + extra }, ...pauseAnimations })
  } else {
    await locator.screenshot({ path: filePath, ...pauseAnimations })
  }
}
let browser
try {
  await waitForPreview()
  browser = await chromium.launch({ headless: true, executablePath })
  const context = await browser.newContext({
    viewport: { width: 1600, height: 960 }, deviceScaleFactor: 1,
    reducedMotion: 'reduce', colorScheme: 'light', locale: 'fr-FR',
  })
  await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort())
  const page = await context.newPage()
  page.setDefaultTimeout(12_000)
  await page.goto(base.href)
  await page.locator('#app-loading').waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Déplier le panneau Palette' }).click()
  const search = page.getByRole('searchbox', { name: 'Rechercher un bloc' })
  await search.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const palette = async key => {
    await search.fill(key)
    return page.locator('[data-palette-key="' + key + '"]')
  }
  const block = key => page.locator('[data-block-id][data-key="' + key + '"]').last()
  const add = async (key, parent) => {
    const item = await palette(key)
    if (parent) await item.dragTo(block(parent).locator('[data-drop-inside]'))
    else await item.click()
  }
  const newFunction = page.getByRole('button', { name: 'Nouvelle fonction' })
  const createBlock = async (key, mode) => {
    await page.locator('[data-trash-trigger]').click()
    if (['function_def', 'function_call', 'function_return', 'param'].includes(key)) {
      await newFunction.click()
      if (key === 'function_call' || key === 'param') await add('param')
      if (key === 'function_call') await page.locator('[data-function-tab="setup"]').click()
      if (key === 'function_return' || key === 'function_call') await add(key)
      if (key === 'param' && mode === 'use') {
        await add('if')
        await add('param', 'if')
      }
    } else if (key === 'switch_branch' || key === 'state_branch') {
      const parent = key === 'switch_branch' ? 'switch_control' : 'state_machine'
      await add(parent)
      await add(key, parent)
    } else {
      if (key === 'else_if' || key === 'else') await add('if')
      if ((key === 'variable' || key === 'constant') && mode !== 'init') await add(key)
      await add(key)
    }
    await page.mouse.move(0, 0)
    const card = block(key)
    await card.waitFor()
    if (key === 'param' && mode === 'use') await card.getByLabel('Paramètre utilisé').waitFor()
    if (mode !== 'standard' && mode !== 'definition' && key !== 'param') {
      const control = card.locator('select[aria-label="mode"], select[aria-label="state"]').first()
      if (!await control.count()) throw new Error('No mode selector for ' + key + ' (' + mode + ')')
      await control.selectOption(mode)
      await control.blur()
      if (await control.inputValue() !== mode) throw new Error('Unexpected mode for ' + key + ' (' + mode + ')')
    }
    return card
  }
  const selected = blockSpecs.filter(spec => !filterKeys.size || filterKeys.has(spec.key))
  if (!selected.length) throw new Error('No matching blocks')
  for (const { key, imageDir } of selected) {
    await screenshot(key === 'function_def' ? newFunction : await palette(key), join(imageDir, key + '-palette.png'))
  }
  let captured = selected.length
  for (const { key, variants, imageDir } of selected) {
    for (const variant of variants) {
      const card = await createBlock(key, variant.mode)
      await screenshot(card, join(imageDir, variant.file))
      captured++
      console.log('Captured ' + key + ': ' + variant.mode)
    }
  }
  const expected = selected.length + selected.reduce((total, spec) => total + spec.variants.length, 0)
  if (captured !== expected || blockSpecs.length !== 75) throw new Error('Screenshot coverage mismatch')
  for (const { key, variants, imageDir } of blockSpecs) {
    for (const file of [key + '-palette.png', ...variants.map(variant => variant.file)]) {
      if (!existsSync(join(imageDir, file))) throw new Error('Missing screenshot ' + file)
    }
  }
  console.log('Captured ' + captured + ' authentic Vue UI screenshots for ' + selected.length + ' blocks')
} finally {
  await browser?.close()
  server?.kill('SIGTERM')
}
