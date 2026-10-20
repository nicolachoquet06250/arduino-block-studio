import { readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const vrRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const scenesRoot = resolve(vrRoot, 'public/scenes')

/** Fail early on invalid native IWSDK scene documents, including the required
 *  root fields that previously prevented World.create / World.loadLevel. */
export function validateScenes() {
  const files = readdirSync(scenesRoot).filter(name => name.endsWith('.iwsdk.scene.json'))
  if (!files.includes('home.iwsdk.scene.json') || !files.includes('workshop.iwsdk.scene.json')) {
    throw new Error('Scènes VR home et workshop obligatoires.')
  }
  const config = JSON.parse(readFileSync(resolve(vrRoot, 'iwsdk.config.json'), 'utf8'))
  if (config.version !== 'iwsdk.project.v1') throw new Error('Version de manifeste IWSDK invalide.')
  const initialScene = resolve(vrRoot, config.scene)
  if (initialScene !== resolve(scenesRoot, 'workshop.iwsdk.scene.json')) {
    throw new Error('Le manifeste doit démarrer dans l’atelier FBX.')
  }

  for (const file of files) {
    const scene = JSON.parse(readFileSync(resolve(scenesRoot, file), 'utf8'))
    if (scene.version !== 'iwsdk.scene.v1') {
      throw new Error(`${file}: $.version doit valoir "iwsdk.scene.v1".`)
    }
    if (scene.units !== 'meters') {
      throw new Error(`${file}: $.units doit valoir "meters".`)
    }
    if (!scene.resources || typeof scene.resources !== 'object' || Array.isArray(scene.resources)) {
      throw new Error(`${file}: $.resources doit être un objet.`)
    }
    if (!scene.components || typeof scene.components !== 'object' || Array.isArray(scene.components)) {
      throw new Error(`${file}: $.components doit être un objet.`)
    }
    if (!Array.isArray(scene.nodes)) {
      throw new Error(`${file}: $.nodes doit être un tableau.`)
    }
    for (const component of ['com.iwsdk.components.DomeGradient', 'com.iwsdk.components.IBLGradient']) {
      const gradient = scene.components[component]
      if (!gradient || typeof gradient !== 'object') {
        throw new Error(`${file}: composant ${component} manquant.`)
      }
      for (const color of ['sky', 'equator', 'ground']) {
        if (!Array.isArray(gradient[color]) || gradient[color].length !== 4 ||
          !gradient[color].every(value => typeof value === 'number' && value >= 0 && value <= 1)) {
          throw new Error(`${file}: couleur ${component}.${color} invalide.`)
        }
      }
    }
  }
  return files
}

const files = validateScenes()
console.log(`Scènes IWSDK valides (structure v1) : ${files.join(', ')}`)
