import { describe, expect, it } from 'vitest'
import { resolveEditorUrl } from '../../vr/src/editorUrl'

describe('SPEC-68: bouton VR vers l’éditeur 2D', () => {
  it('vr editor url: defaults to /editor/ next to the VR base', () => {
    // Revue Codex PR #106 : `../` depuis la base VR pointe sur la landing
    // en racine depuis le déménagement de l'éditeur sur /editor/.
    expect(resolveEditorUrl(
      '/arduino-block-studio/vr/',
      'https://nicolachoquet06250.github.io/arduino-block-studio/vr/',
    )).toBe('https://nicolachoquet06250.github.io/arduino-block-studio/editor/')
    expect(resolveEditorUrl(
      '/vr/',
      'http://127.0.0.1:5173/vr/',
    )).toBe('http://127.0.0.1:5173/editor/')
  })

  it('vr editor url: VITE_EDITOR_URL wins when configured', () => {
    expect(resolveEditorUrl(
      '/arduino-block-studio/vr/',
      'https://nicolachoquet06250.github.io/arduino-block-studio/vr/',
      'https://example.test/studio/',
    )).toBe('https://example.test/studio/')
  })
})
