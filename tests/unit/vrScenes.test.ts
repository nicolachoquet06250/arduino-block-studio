import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const scenesDir = resolve(projectRoot, 'vr/public/scenes')

describe('validité des scènes Meta IWSDK', () => {
  it('valide toutes les scènes avant lancement de la VR', () => {
    const stdout = execFileSync(process.execPath, ['vr/scripts/validate-scenes.mjs'], {
      cwd: projectRoot, encoding: 'utf8',
    })
    expect(stdout).toContain('home.iwsdk.scene.json')
    expect(stdout).toContain('workshop.iwsdk.scene.json')
  })

  it('les trois scènes possèdent le format natif iwsdk.scene.v1', () => {
    for (const name of ['home', 'workshop', 'studio']) {
    const scene = JSON.parse(readFileSync(resolve(scenesDir, `${name}.iwsdk.scene.json`), 'utf8'))
    expect(scene).toMatchObject({
      version: 'iwsdk.scene.v1',
      units: 'meters',
      resources: {},
      nodes: [],
    })
    expect(scene.components['com.iwsdk.components.DomeGradient']).toBeDefined()
    expect(scene.components['com.iwsdk.components.IBLGradient']).toBeDefined()
    }
  })

  it('le manifeste démarre dans une scène présente sur disque', () => {
    const config = JSON.parse(readFileSync(resolve(projectRoot, 'vr/iwsdk.config.json'), 'utf8'))
    expect(config.scene).toBe('./public/scenes/workshop.iwsdk.scene.json')
    expect(readFileSync(resolve(scenesDir, 'workshop.iwsdk.scene.json'), 'utf8')).toContain('iwsdk.scene.v1')
  })
})
