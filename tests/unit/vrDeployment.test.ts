import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const repository = process.cwd()
const validationScript = resolve(repository, 'scripts/verify-pages-bundle.mjs')
const vrEntry = '/arduino-block-studio/vr/assets/main-abc.js'
let testDist = ''

function put(path: string, body: string): void {
  const file = join(testDist, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, body, 'utf8')
}

function verify() {
  return spawnSync(process.execPath, [validationScript, testDist], {
    cwd: repository, encoding: 'utf8',
  })
}

beforeEach(() => {
  testDist = mkdtempSync(join(tmpdir(), 'arduino-studio-pages-'))
  put('index.html', '<script type="module" src="/arduino-block-studio/assets/main2d.js"></script>')
  put('editor/index.html', '<script type="module" src="/arduino-block-studio/assets/main2d.js"></script>')
  put('404.html', '<html>404</html>')
  put('docs/index.html', '<html>Documentation</html>')
  put('arduino-toolchain/assets/manifest.json', '{"version":1}')
  put('vr/index.html', `<script type="module" src="${vrEntry}"></script>`)
  put('vr/assets/main-abc.js', 'console.log("VR")')
  put('vr/models/Atelier_Electronique.fbx', 'FBX binary fixture')
  for (const name of ['home', 'workshop', 'studio']) {
    put(`vr/scenes/${name}.iwsdk.scene.json`, '{"version":"iwsdk.scene.v1"}')
  }
  put('.nojekyll', '')
})

afterEach(() => {
  if (testDist) rmSync(testDist, { recursive: true, force: true })
  testDist = ''
})

describe('assemblage GitHub Pages 2D et VR', () => {
  it('accepte une distribution contenant les deux applications et les assets VR', () => {
    const stdout = execFileSync(process.execPath, [validationScript, testDist], {
      encoding: 'utf8', cwd: repository,
    })
    expect(stdout).toContain('/arduino-block-studio/vr/')
  })

  it('refuse les scènes VR manquantes et le marqueur nojekyll absent', () => {
    rmSync(join(testDist, 'vr/scenes/workshop.iwsdk.scene.json'))
    expect(verify().status).not.toBe(0)
    expect(verify().stderr).toContain('vr/scenes/workshop.iwsdk.scene.json')
    put('vr/scenes/workshop.iwsdk.scene.json', '{}')
    rmSync(join(testDist, '.nojekyll'))
    expect(verify().stderr).toContain('missing .nojekyll')
  })

  it('refuse un mauvais chemin de base VR ou une ressource manquante', () => {
    put('vr/index.html', '<script type="module" src="/assets/main-abc.js"></script>')
    expect(verify().stderr).toContain('VR asset outside /arduino-block-studio/vr/')
    put('vr/index.html', `<script type="module" src="${vrEntry}"></script>`)
    rmSync(join(testDist, 'vr/assets/main-abc.js'))
    expect(verify().stderr).toContain('Missing VR asset')
  })

  it('publie seulement sur push main après validation 2D VR et E2E', () => {
    const workflow = readFileSync(resolve(repository, '.github/workflows/coverage.yml'), 'utf8')
    const config = readFileSync(resolve(repository, 'vr/vite.config.ts'), 'utf8')
    expect(workflow).toContain("if: github.event_name == 'push' && github.ref == 'refs/heads/main'")
    expect(workflow).toMatch(/publish-build:[\s\S]*?needs: \[coverage, immersive-vr, e2e, assemble-site\]/)
    expect(workflow).toContain('name: github-pages-dist')
    expect(workflow).toContain('path: dist/vr/')
    const vrSmoke = workflow.indexOf('tests/e2e/vr-browser-navigation.spec.ts --reporter=html')
    const applicationSuite = workflow.indexOf("--grep-invert 'charge la scène VR et affiche les contrôles adaptés sur PC, tablette et mobile'")
    expect(vrSmoke).toBeGreaterThan(0)
    expect(applicationSuite).toBeGreaterThan(vrSmoke)
    // The WebGL smoke is still mandatory for every Playwright device project.
    expect(workflow).not.toContain('--project=desktop-chromium tests/e2e/vr-browser-navigation.spec.ts')
    expect(config).toContain("'/arduino-block-studio/vr/'")
  })
})
