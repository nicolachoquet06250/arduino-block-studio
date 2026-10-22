import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')

describe('démarrage de l’atelier VR FBX', () => {
  it('ouvre directement la pièce 3D FBX plutôt que l’ancien accueil', () => {
    const manifest = JSON.parse(read('vr/iwsdk.config.json'))
    const source = read('vr/src/main.ts')
    expect(manifest.scene).toBe('./public/scenes/workshop.iwsdk.scene.json')
    expect(source).toContain("let scene: SceneName = 'workshop'")
    expect(source).toContain("await switchScene('workshop')")
    expect(source).toContain("loadWorkshop(world, () => chairSession.sit())")
    expect(statSync(resolve('vr/public/models/Atelier_Electronique.fbx')).size).toBeGreaterThan(1_000_000)
  })

  it('laisse la pièce visible sans grands panneaux jusqu’à ouverture des blocs', () => {
    const source = read('vr/src/main.ts')
    const section = source.split('function renderWorkshop() {')[1]?.split('\nfunction render()')[0] ?? ''
    expect(section).toContain('if (!workshopModel)')
    expect(section).toContain('if (monitorEditor?.visible)')
    expect(section).toContain('if (!workshopUiVisible)')
    expect(section).toContain("button('Voir les blocs'")
    expect(section).toContain("button('Mes projets'")
    expect(section).toContain("workshopUiVisible = true")
    expect(source).toContain("button('Masquer les panneaux'")
    expect(section.indexOf('if (!workshopUiVisible)')).toBeLessThan(
      section.indexOf("header('ATELIER ARDUINO'"),
    )
  })

  it('n’affiche pas Copier C++ dans la barre de commandes des blocs VR', () => {
    const source = read('vr/src/main.ts')
    const toolbar = source.split('if (monitorEditor?.visible) {')[1]?.split('    return\n  }')[0] ?? ''
    expect(toolbar).toContain("button('Pas à pas'")
    expect(toolbar).toContain("button('Debug'")
    expect(toolbar).not.toContain("button('Copier C++'")
  })

  it('évite l’ouverture automatique de l’éditeur de scènes IWSDK en développement', () => {
    const config = read('vr/vite.config.ts')
    expect(config).toContain("process.env.IWSDK_DEV_OPEN ??= 'false'")
    expect(config).toContain('iwsdkDev()')
    expect(config).toContain("base: command === 'build' ? '/arduino-block-studio/vr/' : './'")
  })
})
