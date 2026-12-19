/**
 * Mode d'édition initial de l'éditeur.
 *
 * Le lien « Essayer l'éditeur de câblage » de la landing page arrive sur
 * `/editor/?mode=wiring` : le paramètre reprend le nom interne du mode
 * (`'blocks'` / `'wiring'`, voir App.vue) et sélectionne d'emblée la vue
 * câblage. Sans paramètre ou avec une valeur inconnue, l'éditeur s'ouvre
 * en mode Blocs, comme avant.
 */
export type EditorMode = 'blocks' | 'wiring'

export function initialEditorMode(search: string): EditorMode {
  return new URLSearchParams(search).get('mode') === 'wiring' ? 'wiring' : 'blocks'
}
