import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'

const base = 'http://127.0.0.1:4173/arduino-block-studio/'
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
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  env: { ...process.env, CI: 'true' },
})
async function waitForPreview() {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('Vite preview terminated early')
    try {
      const result = await fetch(base, { signal: AbortSignal.timeout(1000) })
      if (result.ok) return
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 300))
  }
  throw new Error('Vite preview did not start')
}
const pauseAnimations = { animations: 'disabled', caret: 'hide', timeout: 20_000 }
const screenshot = async (locator, filePath) => {
  mkdirSync(dirname(filePath), { recursive: true })
  await locator.scrollIntoViewIfNeeded()
  await locator.screenshot({ path: filePath, ...pauseAnimations })
}
let browser
try {
  await waitForPreview()
  browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1600, height: 960 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(12_000)
  const palette = key => page.locator('[data-palette-key="' + key + '"]')
  const lastCard = () => page.locator('[data-block-id]').last()
  const createFunction = async () => page.getByRole('button', { name: '+ Nouvelle fonction' }).click()
  const navigate = async () => {
    await page.goto(base, { waitUntil: 'networkidle' })
    await page.locator('[data-trash-trigger]').click()
  }
  const createBlock = async (key, mode) => {
    if (key === 'function_def') {
      await createFunction()
    } else if (key === 'function_call') {
      await createFunction()
      await palette('param').click()
      await page.locator('[data-function-tab="setup"]').click()
      await palette(key).click()
    } else if (key === 'param') {
      await createFunction()
      await palette('param').click()
      if (mode === 'use') {
        await palette('if').click()
        const statement = lastCard()
        await palette('param').dragTo(statement.locator('[data-drop-inside]'))
      }
    } else if (key === 'switch_branch') {
      await palette('switch_control').click()
      await palette(key).dragTo(lastCard().locator('[data-drop-inside]'))
    } else if (key === 'state_branch') {
      await palette('state_machine').click()
      await palette(key).dragTo(lastCard().locator('[data-drop-inside]'))
    } else if (key === 'function_return') {
      await createFunction()
      await palette(key).click()
    } else if (key === 'else_if' || key === 'else') {
      await palette('if').click()
      await palette(key).click()
    } else if ((key === 'variable' || key === 'constant') && mode !== 'init') {
      await palette(key).click()
      await palette(key).click()
    } else {
      await palette(key).click()
    }
    const card = lastCard()
    if (mode !== 'standard' && mode !== 'definition' && key !== 'param') {
      const control = card.locator('select[aria-label="mode"], select[aria-label="state"]').first()
      if (await control.count()) {
        await control.selectOption(mode)
      } else {
        throw new Error('No mode selector for ' + key + ' (' + mode + ')')
      }
    }
    return card
  }
  await navigate()
  for (const { key, imageDir } of blockSpecs.filter(spec => !filterKeys.size || filterKeys.has(spec.key))) {
    if (key === 'function_def') {
      await screenshot(page.getByRole('button', { name: '+ Nouvelle fonction' }), join(imageDir, key + '-palette.png'))
    } else {
      await screenshot(palette(key), join(imageDir, key + '-palette.png'))
    }
  }
  const selected = blockSpecs.filter(spec => !filterKeys.size || filterKeys.has(spec.key))
  let captured = selected.length
  for (const { key, variants, imageDir } of selected) {
    for (const variant of variants) {
      await navigate()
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
  console.log('Captured ' + captured + ' authentic Vue UI screenshots for ' + blockSpecs.length + ' blocks')
} finally {
  await browser?.close()
  server.kill('SIGTERM')
}
