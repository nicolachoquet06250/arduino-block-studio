import { config } from '@vue/test-utils'
import type { Component } from 'vue'

// Reproduit l'auto-import de composants de Nuxt (app/components/**, sans
// préfixe de dossier) pour les tests qui montent une page Nuxt. À importer
// explicitement : un enregistrement global dans setup.ts chargerait tous
// les composants avant les vi.mock des autres suites.
const modules = import.meta.glob('../../app/components/**/*.vue', { eager: true }) as Record<string, { default: Component }>
config.global.components = {
  ...config.global.components,
  ...Object.fromEntries(
    Object.entries(modules).map(([path, mod]) => [path.split('/').pop()!.replace(/\.vue$/, ''), mod.default]),
  ),
}
