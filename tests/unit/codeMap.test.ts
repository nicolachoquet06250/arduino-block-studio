import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { generateArduinoCode } from '@/services/arduinoCode'
import { blockAtCodeLine, codeRangeForBlock, generateBlockCodeMap } from '@/services/codeMap'

beforeEach(() => setActivePinia(createPinia()))
describe('SPEC-62: liens blocs ↔ C++', () => {
  it('préserve strictement le code C++ de la compilation et supprime les annotations techniques', () => {
    const w=useWorkspaceStore()
    w.loadExample('blink')
    const mapped=generateBlockCodeMap(w.blocks)
    expect(mapped.code).toBe(generateArduinoCode(w.blocks))
    expect(mapped.code).not.toContain('ABS-MAP-')
    expect(mapped.ranges.length).toBeGreaterThan(2)
  })
  it('localise la portion générée pour une instruction et la retrouve depuis sa ligne', () => {
    const w=useWorkspaceStore()
    w.clearWorkspace()
    const loop=w.addBlock('loop')!
    const id=w.addBlock('digital_write',{pin:13,state:'HIGH'},loop)!
    const mapped=generateBlockCodeMap(w.blocks)
    const range=codeRangeForBlock(mapped.ranges,id)
    expect(range).toBeTruthy()
    const excerpt=mapped.code.split('\n').slice(range!.startLine-1,range!.endLine).join('\n')
    expect(excerpt).toContain('digitalWrite(13, HIGH);')
    expect(blockAtCodeLine(mapped.ranges,range!.startLine)).toBe(id)
    expect(blockAtCodeLine(mapped.ranges,1)).toBeNull()
  })
  it('associe les bornes setup et loop aux blocs de structure racine', () => {
    const w = useWorkspaceStore()
    w.clearWorkspace()
    const setupId = w.addBlock('setup')!
    const loopId = w.addBlock('loop')!
    const map = generateBlockCodeMap(w.blocks)
    for (const [id, name] of [[setupId, 'setup'], [loopId, 'loop']] as const) {
      const range = codeRangeForBlock(map.ranges, id)
      expect(range).toBeTruthy()
      const lines = map.code.split('\\n')
      expect(lines[range!.startLine - 1]).toBe(`void ${name}() {`)
      expect(lines[range!.endLine - 1]).toBe('}')
    }
  })

  it('choisit le bloc imbriqué le plus précis et n’altère pas une fonction utilisateur', () => {
    const w=useWorkspaceStore()
    w.clearWorkspace()
    const fnId=w.createFunction()
    const block=w.addBlock('if',{left:1,operator:'==',right:1},fnId)!
    const inner=w.addBlock('delay',{ms:500},block)!
    const mapped=generateBlockCodeMap(w.blocks)
    expect(mapped.code).toBe(generateArduinoCode(w.blocks))
    const range=codeRangeForBlock(mapped.ranges,inner)!
    expect(blockAtCodeLine(mapped.ranges,range.startLine)).toBe(inner)
    expect(codeRangeForBlock(mapped.ranges,fnId)).toBeTruthy()
  })
})
