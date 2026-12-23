import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { effectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { blockDefinitions } from '#shared/data/blocks'
import { blockPieces } from '~/services/blockPieces'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulationClock } from '~/composables/useSimulationClock'
import { useSimulatorStore } from '~/stores/simulator'
import { generateBlockCodeMap } from '~/services/codeMap'
import { parseProjectFile, serializeProject } from '~/services/projects'

beforeEach(() => setActivePinia(createPinia()))

describe('Pièces du programme', () => {
  it('UNIT-PIECES-01: toutes les pièces du catalogue ont un fond SVG et une forme cohérente', () => {
    expect(Object.keys(blockPieces).sort()).toEqual(Object.keys(blockDefinitions).sort())
    expect(Object.keys(blockPieces)).toHaveLength(75)
    const puzzles = new Set(Object.values(blockPieces)
      .filter(([shape]) => shape === 'instruction' || shape === 'dual').map(([, asset]) => asset))
    const expressions = Object.values(blockPieces).filter(([shape]) => shape === 'expression')
    expect(expressions).toHaveLength(34)
    for (const [, asset] of expressions) expect(puzzles.has(asset)).toBe(true)
    for (const [key, [shape, asset]] of Object.entries(blockPieces)) {
      const isContainer = blockDefinitions[key as keyof typeof blockPieces].type === 'container'
      expect(['hat', 'container'].includes(shape), key).toBe(isContainer)
      const svg = readFileSync(`public/figma-blocks/${asset}.svg`, 'utf8')
      expect(svg).toContain('<svg')
      expect(svg).not.toContain('<script')
      expect(svg, key).toMatch(isContainer ? /height="(137|169)"/ : /height="(91|123)"/)
    }
  })

  it('UNIT-PIECES-02: désactiver une instruction suspend son exécution et préserve le projet', () => {
    const w = useWorkspaceStore()
    const setup = w.addBlock('setup')!
    const output = w.addBlock('digital_write', { pin: 13, state: 'HIGH' }, setup)!
    const sim = useSimulatorStore()
    const scope = effectScope()
    const clock = scope.run(() => useSimulationClock())!
    try {
      expect(w.toggleBlock(output)).toBe(true)
      const raw = serializeProject({ id: 'blink', name: 'Blink', createdAt: 1, updatedAt: 1,
        activeFunctionId: null, blocks: w.blocks })
      expect(parseProjectFile(raw).blocks[0]?.children[0]?.disabled).toBe(true)
      expect(() => parseProjectFile(raw.replace('"disabled": true', '"disabled": 1'))).toThrow()
      const map = generateBlockCodeMap(w.blocks)
      expect(map.code).not.toContain('digitalWrite(')
      expect(map.ranges.some(range => range.blockId === output)).toBe(false)
      clock.start()
      expect(sim.led13).toBe(false)
      clock.stop()
      expect(w.toggleBlock(output)).toBe(true)
      expect(generateBlockCodeMap(w.blocks).code).toContain('digitalWrite(13, HIGH);')
      clock.start()
      expect(sim.led13).toBe(true)
    } finally {
      scope.stop()
    }
  })

  it('UNIT-PIECES-03: suspendre une condition masque les branches associées sans supprimer les enfants', () => {
    const w = useWorkspaceStore()
    const loop = w.addBlock('loop')!
    const condition = w.addBlock('if', {}, loop)!
    w.addBlock('else_if', {}, loop)
    const otherwise = w.addBlock('else', {}, loop)!
    const delay = w.addBlock('delay', { ms: 42 }, otherwise)!
    const next = w.addBlock('delay', { ms: 73 }, loop)!
    expect(w.toggleBlock(condition)).toBe(true)
    expect(w.activeBlocks[0]?.children.map(block => block.id)).toEqual([next])
    expect(w.findBlock(delay)?.fields.ms).toBe(42)
    expect(generateBlockCodeMap(w.blocks).code).not.toContain('else')
    expect(w.toggleBlock(loop)).toBe(true)
    expect(generateBlockCodeMap(w.blocks).ranges).toHaveLength(0)
    expect(w.toggleBlock(loop)).toBe(true)
    expect(w.toggleBlock(condition)).toBe(true)
    expect(generateBlockCodeMap(w.blocks).code).toContain('delay(42);')
    expect(w.toggleBlock('absent')).toBe(false)
    const variable = w.addBlock('variable', { mode: 'init' })!
    expect(w.toggleBlock(variable)).toBe(false)
    expect(w.updateField(variable, 'mode', 'assign')).toBe(true)
    expect(w.toggleBlock(variable)).toBe(true)
    expect(w.updateField(variable, 'mode', 'init')).toBe(true)
    expect(w.findBlock(variable)?.disabled).toBeUndefined()
  })
})
