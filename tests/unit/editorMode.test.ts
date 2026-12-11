import { describe, expect, it } from 'vitest'
import { initialEditorMode } from '@/services/editorMode'

describe('SPEC-68/SPEC-64: mode initial de l’éditeur depuis l’URL', () => {
  it('editor mode: ?mode=wiring opens the wiring editor, anything else keeps blocks', () => {
    // Lien « Essayer l'éditeur de câblage » de la landing : arrivée directe
    // en mode câblage, commutateur déjà en position Câblage.
    expect(initialEditorMode('?mode=wiring')).toBe('wiring')
    expect(initialEditorMode('?mode=wiring&autre=1')).toBe('wiring')
    // Non-régression : sans paramètre, valeur explicite ou inconnue,
    // l'éditeur s'ouvre en mode Blocs comme avant.
    expect(initialEditorMode('')).toBe('blocks')
    expect(initialEditorMode('?mode=blocks')).toBe('blocks')
    expect(initialEditorMode('?mode=cablage')).toBe('blocks')
    expect(initialEditorMode('?autre=wiring')).toBe('blocks')
  })
})
