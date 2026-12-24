import { describe, expect, it } from 'vitest'
import { reconstructSketchImport } from '~/services/sketchImport'
import { encodeIntelHex } from '~/services/hexImport'

const SKETCH_OK = `void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
`
const SKETCH_UNTRANSLATABLE = `#include <Arduino.h>
void setup() {
  pinMode(13, OUTPUT);
  delayMicroseconds(800);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
}
`

describe('reconstruction import .ino/.hex dashboard', () => {
  it('UNIT-SAAS-IMPORT-01: un .ino valide est reconstitué en blocs prêts pour le cloud', () => {
    const result = reconstructSketchImport('clignotant.ino', SKETCH_OK)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.kind).toBe('ino')
    expect(result.name).toBe('clignotant')
    expect(result.blockCount).toBeGreaterThan(0)
    expect(result.content.blocks.length).toBeGreaterThan(0)
  })

  it('UNIT-SAAS-IMPORT-02: code .ino non reconstitué intégralement, erreur claire sans contenu partiel', () => {
    const result = reconstructSketchImport('partiel.ino', SKETCH_UNTRANSLATABLE)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toContain('Code non reconstitué intégralement')
    expect(result.error).toContain('delayMicroseconds')
    expect(result.error).toContain('Aucun projet partiel n\'a été créé')
    expect(result).not.toHaveProperty('content')
  })

  it('UNIT-SAAS-IMPORT-03: .hex sans modèle, décompilation impossible explicite sans contenu', () => {
    const result = reconstructSketchImport('firmware.hex', encodeIntelHex(new Uint8Array([0x0C, 0x94, 0x34, 0x00])))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toContain('Décompilation impossible')
    expect(result.error).toContain('ne contient pas de modèle de blocs')
    expect(result.error).toContain('Aucun projet n\'a été créé')
    expect(result).not.toHaveProperty('content')
  })

  it('UNIT-SAAS-IMPORT-04: extension non supportée et sketch invalide refusés clairement', () => {
    const txt = reconstructSketchImport('notes.txt', SKETCH_OK)
    expect(txt.ok).toBe(false)
    if (!txt.ok) expect(txt.error).toContain('Extension non supportée : « .txt »')
    const invalid = reconstructSketchImport('vide.ino', 'int x = 1;\n')
    expect(invalid.ok).toBe(false)
    if (!invalid.ok) {
      expect(invalid.error).toContain('Reconstitution impossible')
      expect(invalid.error).toContain('Aucun projet n\'a été créé')
    }
  })
})
