import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE_BASE = '/arduino-block-studio/'
const VR_BASE = `${SITE_BASE}vr/`

/**
 * Check the actual combined GitHub Pages artifact, not only the separate Vite
 * builds. The same validation runs when staging and immediately before deploy.
 */
export function verifyPagesBundle(distDirectory) {
  const dist = resolve(distDirectory)
  const required = [
    'index.html',
    'editor/index.html',
    '404.html',
    'docs/index.html',
    'arduino-toolchain/assets/manifest.json',
    'vr/index.html',
    'vr/scenes/home.iwsdk.scene.json',
    'vr/scenes/workshop.iwsdk.scene.json',
    'vr/scenes/studio.iwsdk.scene.json',
    'vr/models/Atelier_Electronique.fbx',
  ]

  for (const path of required) {
    const file = join(dist, path)
    if (!existsSync(file) || !statSync(file).isFile() || statSync(file).size === 0) {
      throw new Error(`GitHub Pages: missing or empty ${path}`)
    }
  }

  if (!existsSync(join(dist, '.nojekyll'))) {
    throw new Error('GitHub Pages: missing .nojekyll marker')
  }

  const index2d = readFileSync(join(dist, 'index.html'), 'utf8')
  const indexVr = readFileSync(join(dist, 'vr/index.html'), 'utf8')
  if (index2d === indexVr) {
    throw new Error('GitHub Pages: 2D and VR entrypoints must be different')
  }

  if (!index2d.includes(`${SITE_BASE}assets/`)) {
    throw new Error(`2D entrypoint must use the ${SITE_BASE} base`)
  }

  const assetPaths = [...indexVr.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)]
    .map(match => match[1])
    .filter(path => path?.includes('/assets/'))

  if (!assetPaths.length) {
    throw new Error('VR entrypoint does not reference any bundled assets')
  }
  for (const url of assetPaths) {
    if (!url?.startsWith(`${VR_BASE}assets/`)) {
      throw new Error(`VR asset outside ${VR_BASE}: ${url}`)
    }
    const relative = url.slice(VR_BASE.length)
    const absolute = resolve(dist, 'vr', relative)
    if (!absolute.startsWith(resolve(dist, 'vr') + sep) ||
        !existsSync(absolute) || !statSync(absolute).isFile()) {
      throw new Error(`Missing VR asset in packaged output: ${relative}`)
    }
  }

  return { base: VR_BASE, assets: assetPaths.length }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const checked = verifyPagesBundle(process.argv[2] || 'dist')
    console.log(`GitHub Pages 2D + VR validated: ${checked.base}, ${checked.assets} asset(s).`)
  } catch (cause) {
    console.error(cause instanceof Error ? cause.message : String(cause))
    process.exitCode = 1
  }
}
