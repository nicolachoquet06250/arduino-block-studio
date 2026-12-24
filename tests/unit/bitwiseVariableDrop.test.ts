import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import { applyReferenceDrop, parseReferencePayload } from '~/services/fieldReferences'
import { generateArduinoCode } from '~/services/arduinoCode'
import { isFieldBuiltin } from '#shared/types/blocks'
import type { ParameterDataType } from '#shared/types/blocks'

beforeEach(() => setActivePinia(createPinia()))

describe('bitwise assignment drag and drop', () => {
  it('bitwise DnD: palette and existing OR/AND blocks populate integer variable values', () => {
    const w = useWorkspaceStore()
    const types: ParameterDataType[] = ['byte','char','short','unsigned short','int','unsigned int','long','unsigned long']
    const sim = useSimulatorStore()
    const existing = w.addBlock('bitwise_logic', { mode:'and', left: 5, right: 3 })!
    expect(parseReferencePayload('bitwise_logic')).toEqual({ action: 'add', key: 'bitwise_logic' })
    for (const [i,type] of types.entries()) {
      const variable = w.addBlock('variable', { name: `mask_${i}`, mode: 'init', dataType: type })!
      expect(applyReferenceDrop(w, { action: 'add', key: 'bitwise_logic' }, variable, 'value'), `palette: ${type}`).toBe(true)
      const afterPalette = w.findBlock(variable)!.fields.value
      expect(isFieldBuiltin(afterPalette)).toBe(true)
      expect(sim.readNumber(afterPalette)).toBe(7) // default 5 | 3
      expect(applyReferenceDrop(w, { action: 'move', id: existing }, variable, 'value'), `workspace: ${type}`).toBe(true)
      const afterMove = w.findBlock(variable)!.fields.value
      expect(isFieldBuiltin(afterMove)).toBe(true)
      expect(afterMove).toMatchObject({ kind:'builtin', key:'bitwise_logic', args:{ mode:'and',left:5,right:3 } })
      expect(sim.readNumber(afterMove)).toBe(1)
    }
    const sketch = generateArduinoCode(w.blocks)
    expect(sketch).toContain('int ab_var_mask_4')
    expect(sketch).toContain('unsigned long ab_var_mask_7')
    expect(sketch).toContain('((unsigned long)(5)) & ((unsigned long)(3))')
    // Assignment to an existing declaration is supported, too.
    const assign = w.addBlock('variable', { mode:'assign', name:'mask_4' })!
    expect(applyReferenceDrop(w, { action:'add',key:'bitwise_logic' }, assign,'value')).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('ab_var_mask_4 = ')
  })

  it('bitwise DnD: rejects float bool and incompatible references without clearing the value', () => {
    const w = useWorkspaceStore()
    for (const type of ['bool','float','double'] as const) {
      const target = w.addBlock('variable',{ name: `reject_${type}`,mode:'init', dataType:type,value:0 })!
      expect(applyReferenceDrop(w,{action:'add',key:'bitwise_logic'},target,'value')).toBe(false)
      expect(w.findBlock(target)!.fields.value).toBe(0)
    }
    const variable = w.addBlock('variable',{ name:'correct',mode:'init',dataType:'int',value:0 })!
    expect(applyReferenceDrop(w,{action:'add',key:'bitwise_logic'},variable,'value')).toBe(true)
    expect(w.updateField(variable,'dataType','bool')).toBe(false)
    expect(w.findBlock(variable)!.fields.dataType).toBe('int')
    w.addBlock('variable',{name:'wrong_source',mode:'init',dataType:'float'})
    expect(w.setFieldReference(variable,'value','variable','wrong_source')).toBe(false)
    expect(w.findBlock(variable)!.fields.value).toMatchObject({kind:'builtin',key:'bitwise_logic'})
    // Existing exact-type builtins still reject mismatched integer destinations.
    expect(applyReferenceDrop(w,{action:'add',key:'random_number'},variable,'value')).toBe(false)
  })
})
