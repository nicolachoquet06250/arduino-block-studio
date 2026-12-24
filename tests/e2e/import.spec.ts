import { readFileSync } from 'node:fs'
import { test, expect, type Page } from '@playwright/test'
import { cards, loginDev } from './helpers'

const BLINK_INO = `#include <Arduino.h>
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}
`

async function openProjectsModal(page: Page) {
  await page.locator('#btn-project-menu').click()
  await page.locator('#btn-projects').click()
  await expect(page.locator('#projects-modal')).toBeVisible()
}

/** Reconstitue l'image flash d'un Intel HEX et y retrouve le modèle embarqué. */
function findEmbeddedModelInHex(hex: string): { offset: number; json: string } {
  const image = new Uint8Array(32768).fill(0xFF)
  let base = 0
  for (const line of hex.split('\n')) {
    if (!line.startsWith(':')) continue
    const count = Number.parseInt(line.slice(1, 3), 16)
    const address = Number.parseInt(line.slice(3, 7), 16)
    const type = Number.parseInt(line.slice(7, 9), 16)
    if (type === 4) { base = Number.parseInt(line.slice(9, 13), 16) << 16; continue }
    if (type !== 0) continue
    for (let i = 0; i < count; i++) image[base + address + i] = Number.parseInt(line.slice(9 + i * 2, 11 + i * 2), 16)
  }
  const magic = Buffer.from('ABS1')
  const offset = Buffer.from(image).indexOf(magic)
  expect(offset).toBeGreaterThanOrEqual(0)
  expect(image[offset + 4]).toBe(1)
  const length = image[offset + 5]! | (image[offset + 6]! << 8) | (image[offset + 7]! << 16) | (image[offset + 8]! << 24)
  const json = Buffer.from(image.subarray(offset + 9, offset + 9 + length)).toString('utf8')
  expect(() => JSON.parse(json)).not.toThrow()
  return { offset, json }
}

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Import flows checked once in desktop Chromium')
  // Connecté Maker : import .ino/.hex réservé Maker+, démo déconnectée exclue.
  await loginDev(page)
  await page.goto('editor/')
  await expect(page.locator('#app-loading')).toBeHidden({ timeout: 20_000 })
})

test('e2e: creating a project from an ino file opens the rebuilt workspace', async ({ page }) => {
  await openProjectsModal(page)
  // Un seul champ fichier pour les deux extensions (2026-12-18).
  await expect(page.locator('#project-import-sketch')).toHaveText(/Importer \.ino\/\.hex/)
  await expect(page.locator('input[accept=".ino,.hex"]')).toHaveCount(1)
  await page.locator('input[aria-label="Importer un fichier .ino ou .hex"]').setInputFiles({
    name: 'blink.ino', mimeType: 'text/plain', buffer: Buffer.from(BLINK_INO),
  })
  await expect(page.locator('#import-preview')).toBeVisible()
  await expect(page.locator('#import-preview')).toContainText('blocs reconstruits')
  await expect(page.locator('#import-preview')).toContainText('Toutes les lignes ont été traduites.')
  await expect(page.locator('#import-confirm')).toBeVisible()
  await page.locator('#import-confirm').click()
  await expect(page.locator('#projects-modal')).toContainText('Projet importé depuis blink.ino')
  await page.getByRole('button', { name: 'Fermer les projets' }).click()
  await expect(page.locator('#projects-modal')).toBeHidden()
  await expect(cards(page)).toHaveCount(7)
  await expect(page.locator('#block-count')).toHaveText('7 blocs')
})

test('e2e: compiling with embedding then importing the hex recreates the project', async ({ page }) => {
  test.setTimeout(300_000)
  // Le projet initial est Blink : on compile une première fois, puis on
  // active l'embarquement et on recompile depuis la modale.
  await page.getByRole('button', { name: 'Compiler', exact: true }).click()
  await expect(page.getByRole('dialog', { name: /Compilation Arduino Uno/ })).toBeVisible()
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée', { timeout: 170_000 })
  await page.locator('#embed-model').check()
  await page.locator('#btn-compile-modal').click()
  await expect(page.locator('#compilation-logs')).toContainText('Modèle de blocs embarqué', { timeout: 170_000 })
  await expect(page.locator('#compilation-status')).toContainText('Compilation terminée', { timeout: 170_000 })
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Télécharger .hex' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('arduino-uno-firmware.hex')
  const hexPath = await download.path()
  expect(hexPath).not.toBeNull()
  const hex = readFileSync(hexPath!, 'utf8')
  expect(hex.startsWith(':')).toBe(true)
  // Les octets du magique `ABS1` survivent à la chaîne avr-gcc WASM
  // (référence opaque dans setup(), sinon `--gc-sections` collecte la section).
  // On décode l'image flash : le magique peut chevaucher deux records Intel HEX.
  const model = findEmbeddedModelInHex(hex)
  // Le JSON embarqué contient 2 blocs racines (setup/loop) et 7 blocs au total.
  type BlockTree = { children?: BlockTree[] }
  const countBlocks = (blocks: BlockTree[]): number =>
    blocks.reduce((n, b) => n + 1 + countBlocks(b.children ?? []), 0)
  expect(countBlocks(JSON.parse(model.json).project.blocks as BlockTree[])).toBe(7)
  await page.getByRole('button', { name: 'Fermer la compilation' }).click()
  await expect(page.locator('#compilation-modal')).toBeHidden()
  await openProjectsModal(page)
  // Champ unique .ino/.hex : le routage suit l'extension, donc on fournit
  // le firmware sous son vrai nom (le chemin temporaire Playwright n'a pas
  // forcément l'extension .hex, contrairement au fichier de l'utilisateur).
  await page.locator('input[aria-label="Importer un fichier .ino ou .hex"]').setInputFiles({
    name: 'arduino-uno-firmware.hex', mimeType: 'text/plain', buffer: readFileSync(hexPath!),
  })
  await expect(page.locator('#import-preview')).toBeVisible()
  await expect(page.locator('#import-preview')).toContainText('blocs décodés')
  await page.locator('#import-confirm').click()
  await expect(page.locator('#projects-modal')).toContainText('Projet importé depuis arduino-uno-firmware.hex et ouvert')
  await page.getByRole('button', { name: 'Fermer les projets' }).click()
  await expect(page.locator('#projects-modal')).toBeHidden()
  await expect(cards(page)).toHaveCount(7)
  await expect(page.locator('#block-count')).toHaveText('7 blocs')
})
