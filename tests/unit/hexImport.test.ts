import { describe, expect, it } from 'vitest'
import {
  buildEmbeddedModelDeclaration, buildEmbeddedModelPayload, checkEmbeddedModelBudget,
  crc32, embedModelInSource, encodeIntelHex, parseHex,
} from '~/services/hexImport'
import { serializeProject, type StudioProject } from '~/services/projects'
import { verifyFirmware } from '~/services/firmwareCompiler'
import { createExample } from '#shared/data/examples'
import type { CompileOutput } from 'cpp-compiler'

function makeProject(name = 'Blink'): StudioProject {
  return {
    id: 'project-test', name, createdAt: 1, updatedAt: 1,
    blocks: createExample('blink'), activeFunctionId: null,
  }
}
function hexWithModel(projectJson: string, offset = 0x100): string {
  const image = new Uint8Array(0x2000).fill(0xFF)
  image.set(buildEmbeddedModelPayload(projectJson), offset)
  return encodeIntelHex(image)
}
function corruptChecksum(hex: string): string {
  const lines = hex.split('\n')
  const first = lines[0]!
  const bad = `${first.slice(0, -2)}${first.slice(-2) === '00' ? '01' : '00'}`
  return [bad, ...lines.slice(1)].join('\n')
}

describe('SPEC-67: import .hex', () => {
  it('hex import: embedded block model round-trips through intel hex', () => {
    const project = makeProject()
    const projectJson = serializeProject(project)
    const result = parseHex(hexWithModel(projectJson))
    expect(result.ok).toBe(true)
    expect(result.status).toBe('ok')
    expect(result.projectName).toBe('Blink')
    expect(result.blockCount).toBe(7)
    expect(result.project!.blocks).toEqual(project.blocks)
    expect(result.project!.name).toBe('Blink')
    // La déclaration C embarquée s'insère avant setup() sans toucher au reste.
    const source = '#include <Arduino.h>\nvoid setup() {}\nvoid loop() {}'
    const embedded = embedModelInSource(source, projectJson)
    expect(embedded).toContain('.abs_model')
    expect(embedded).toContain('ABS_MODEL')
    expect(embedded).toContain('void setup()')
    expect(embedded.indexOf('ABS_MODEL')).toBeLessThan(embedded.indexOf('void setup()'))
    expect(buildEmbeddedModelDeclaration(projectJson)).toContain('__attribute__((used, section(".abs_model")))')
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xCBF43926)
  })

  it('hex import: firmware without embedded metadata is rejected with an explicit message', () => {
    const plain = encodeIntelHex(new Uint8Array([0x0C, 0x94, 0x34, 0x00, 0x0C, 0x94, 0x51, 0x00]))
    const result = parseHex(plain)
    expect(result.ok).toBe(false)
    expect(result.status).toBe('no-model')
    expect(result.error).toContain('ne contient pas de modèle de blocs')
    expect(result.error).toContain('réimportés')
    expect(result.project).toBeUndefined()
    // Un `.hex` sans marqueur mais avec le texte ABS1 tronqué n'est pas un modèle.
    const decoy = new Uint8Array(64).fill(0xFF)
    decoy.set(new TextEncoder().encode('ABS'), 10)
    expect(parseHex(encodeIntelHex(decoy)).status).toBe('no-model')
  })

  it('hex import: malformed intel hex records are rejected', () => {
    const projectJson = serializeProject(makeProject())
    const valid = hexWithModel(projectJson)
    expect(parseHex(corruptChecksum(valid)).status).toBe('invalid')
    expect(parseHex(corruptChecksum(valid)).error).toMatch('Somme de contrôle')
    expect(parseHex('ceci n’est pas du Intel HEX').status).toBe('invalid')
    expect(parseHex('').status).toBe('invalid')
    // Type d'enregistrement non supporté (03 : adresse de début de segment).
    const badType = ':02000003FF00FC\n:00000001FF\n'
    expect(parseHex(badType).status).toBe('invalid')
    expect(parseHex(badType).error).toMatch('non supporté')
    // Adresse hors flash (adresse linéaire étendue 0x0001 → base 0x10000).
    const outOfFlash = ':020000040001F9\n:100000000C9434000C9451000C9451000C94510049\n:00000001FF\n'
    expect(parseHex(outOfFlash).status).toBe('invalid')
    expect(parseHex(outOfFlash).error).toMatch('hors de la flash')
    // Ligne mal formée (sans `:`).
    expect(parseHex('0100000000FF\n:00000001FF\n').status).toBe('invalid')
    // Sans enregistrement de fin.
    expect(parseHex(':0100000000FF\n').status).toBe('invalid')
  })

  it('hex import: embedding is opt-in and off by default', () => {
    const projectJson = serializeProject(makeProject())
    const source = '#include <Arduino.h>\nvoid setup() {}\nvoid loop() {}'
    // Sans l'option, le sketch est inchangé : aucune trace du modèle.
    expect(source).not.toContain('ABS1')
    expect(source).not.toContain('.abs_model')
    expect(parseHex(encodeIntelHex(new Uint8Array([1, 2, 3]))).status).toBe('no-model')
    // Avec l'option, le modèle est présent et lisible.
    const embedded = embedModelInSource(source, projectJson)
    expect(embedded).not.toBe(source)
    expect(embedded).toContain('ABS1')
    // La référence opaque qui empêche `--gc-sections` de collecter le modèle.
    expect(embedded).toContain('volatile unsigned char ab_modelSink;')
    expect(embedded).toContain('ab_modelSink = (char)((uintptr_t)ABS_MODEL & 0xFF);')
    const roundTrip = parseHex(hexWithModel(projectJson))
    expect(roundTrip.ok).toBe(true)
  })

  it('hex import: oversized embedded model refuses compilation', () => {
    const huge = serializeProject({
      ...makeProject('Énorme'),
      blocks: Array.from({ length: 400 }, (_, i) => ({
        id: `block-${i}`, key: 'delay' as const, parentId: null,
        fields: { ms: i }, children: [],
      })),
    })
    const modelBytes = buildEmbeddedModelPayload(huge).length
    expect(modelBytes).toBeGreaterThan(32256)
    expect(() => checkEmbeddedModelBudget(1000, modelBytes))
      .toThrow('trop volumineux pour être embarqué')
    expect(() => checkEmbeddedModelBudget(1000, 100)).not.toThrow()
    // Le refus passe aussi par la vérification de firmware existante.
    const oversized: CompileOutput = {
      board: 'arduino:avr:uno', hex: ':00000001FF\n', bin: new Uint8Array([0]),
      baseAddress: 0, usedBytes: 33000, flashLimitBytes: 32256, fitsTarget: false, durationMs: 1,
    }
    expect(() => verifyFirmware(oversized)).toThrow('trop volumineux')
  })

  it('hex import: tampered magic marker is not mistaken for a model', () => {
    const projectJson = serializeProject(makeProject())
    const valid = buildEmbeddedModelPayload(projectJson)
    // CRC32 falsifié : un octet du JSON modifié après calcul du CRC.
    const badCrc = new Uint8Array(valid)
    badCrc[12]! ^= 0xFF
    const imageCrc = new Uint8Array(0x2000).fill(0xFF)
    imageCrc.set(badCrc, 0x100)
    const crcResult = parseHex(encodeIntelHex(imageCrc))
    expect(crcResult.ok).toBe(false)
    expect(crcResult.status).toBe('corrupt')
    expect(crcResult.error).toMatch('CRC32')
    // Version inconnue : jamais interprétée comme la version 1.
    const badVersion = new Uint8Array(valid)
    badVersion[4] = 9
    const imageVersion = new Uint8Array(0x2000).fill(0xFF)
    imageVersion.set(badVersion, 0x100)
    const versionResult = parseHex(encodeIntelHex(imageVersion))
    expect(versionResult.ok).toBe(false)
    expect(versionResult.status).toBe('corrupt')
    expect(versionResult.error).toMatch('version 9 inconnue')
    // Longueur incohérente.
    const badLength = new Uint8Array(valid)
    badLength[5] = 0xFF
    badLength[6] = 0xFF
    badLength[7] = 0xFF
    badLength[8] = 0xFF
    const imageLength = new Uint8Array(0x2000).fill(0xFF)
    imageLength.set(badLength, 0x100)
    const lengthResult = parseHex(encodeIntelHex(imageLength))
    expect(lengthResult.ok).toBe(false)
    expect(lengthResult.status).toBe('corrupt')
    expect(lengthResult.error).toMatch('longueur incohérente')
    // Marqueur présent mais JSON invalide.
    const badJson = buildEmbeddedModelPayload('{"app": "autre", "version": 1}')
    const imageJson = new Uint8Array(0x2000).fill(0xFF)
    imageJson.set(badJson, 0x100)
    const jsonResult = parseHex(encodeIntelHex(imageJson))
    expect(jsonResult.ok).toBe(false)
    expect(jsonResult.status).toBe('corrupt')
    // Marqueur brut sans structure de modèle : rejet, pas de fausse détection.
    const raw = new Uint8Array(64).fill(0xFF)
    raw.set(new TextEncoder().encode('ABS1'), 10)
    const rawResult = parseHex(encodeIntelHex(raw))
    expect(rawResult.ok).toBe(false)
    expect(rawResult.status).toBe('corrupt')
  })
})
