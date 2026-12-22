import { rmSync } from 'node:fs'

// Tous les jobs Nuxt passent par le prebuild de npm, y compris les déploiements manuels.
if (process.env.CI === 'true' || process.env.CI === '1') {
  rmSync(new URL('../.output', import.meta.url), { recursive: true, force: true })
  console.log('CI : dossier .output nettoyé avant le build Nuxt.')
}
