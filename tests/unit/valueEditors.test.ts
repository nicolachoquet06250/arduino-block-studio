import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { characterFromValue, characterToValue, editorForType, parseEditorNumber } from '@/services/valueEditors'

beforeEach(() => setActivePinia(createPinia()))
describe('type-aware literal input and comparison inference', () => {
  it('boolean and decimal Arduino types use semantic checkbox and fractional editors', () => {
    expect(editorForType('bool')).toEqual({kind:'checkbox'})
    for (const type of ['float','double'] as const) {
      expect(editorForType(type)).toMatchObject({kind:'number',step:'any',inputMode:'decimal'})
    }
    expect(editorForType('char')).toEqual({kind:'character',inputMode:'text'})
  })
  it('all integer Arduino types retain integer input steps and appropriate bounds', () => {
    for(const type of ['byte','short','unsigned short','int','unsigned int','long','unsigned long'] as const) {
      expect(editorForType(type)).toMatchObject({kind:'number',step:1,inputMode:'numeric'})
    }
    expect(editorForType('byte')).toMatchObject({min:0,max:255})
    expect(editorForType('unsigned int')).toMatchObject({min:0,max:65535})
    expect(editorForType('short')).toMatchObject({min:-32768,max:32767})
    expect(editorForType('long')).toMatchObject({min:-2147483648,max:2147483647})
    expect(editorForType('unsigned long')).toMatchObject({min:0,max:4294967295})
    expect(editorForType(null,0,255)).toMatchObject({min:0,max:255})
  })
  it('numeric editor clips to bounds and rejects fractional integer or malformed input', () => {
    const byte=editorForType('byte')
    expect(parseEditorNumber('300',byte)).toBe(255)
    expect(parseEditorNumber('-3',byte)).toBe(0)
    expect(parseEditorNumber('12.5',byte)).toBeNull()
    expect(parseEditorNumber('abc',byte)).toBeNull()
    expect(parseEditorNumber('2.75',editorForType('float'))).toBe(2.75)
    expect(parseEditorNumber('Infinity',editorForType('double'))).toBeNull()
  })
  it('character editor round-trips printable ASCII without changing the numeric data model', () => {
    expect(characterFromValue(65)).toBe('A')
    expect(characterToValue('A')).toBe(65)
    expect(characterToValue('')).toBe(0)
    expect(characterToValue('AB')).toBeNull()
    expect(characterToValue('é')).toBeNull()
    expect(characterFromValue(0)).toBe('')
    expect(characterFromValue(300)).toBe('')
  })
  it('comparison literals inherit bool type from a variable or constant in either operand', () => {
    const store=useWorkspaceStore()
    store.addBlock('variable',{name:'enabled',dataType:'bool'})
    store.addBlock('constant',{name:'ready',dataType:'bool'})
    const conditional=store.addBlock('if')!
    const other=store.addBlock('else_if')!
    expect(store.inputValueType(conditional,'right')).toBeNull()
    expect(store.setFieldReference(conditional,'left','variable','enabled')).toBe(true)
    expect(store.inputValueType(conditional,'right')).toBe('bool')
    expect(store.inputValueType(conditional,'left')).toBeNull()
    expect(store.setFieldReference(other,'right','constant','ready')).toBe(true)
    expect(store.inputValueType(other,'left')).toBe('bool')
  })
  it('comparison inference understands float, char and unsigned references and function results', () => {
    const store=useWorkspaceStore()
    store.addBlock('variable',{name:'distance',dataType:'double'})
    store.addBlock('constant',{name:'letter',dataType:'char',value:65})
    store.addBlock('variable',{name:'count',dataType:'unsigned long'})
    const a=store.addBlock('if')!
    const b=store.addBlock('if')!
    const c=store.addBlock('if')!
    expect(store.setFieldReference(a,'left','variable','distance')).toBe(true)
    expect(store.inputValueType(a,'right')).toBe('double')
    expect(store.setFieldReference(b,'right','constant','letter')).toBe(true)
    expect(store.inputValueType(b,'left')).toBe('char')
    expect(store.setFieldReference(c,'right','variable','count')).toBe(true)
    expect(store.inputValueType(c,'left')).toBe('unsigned long')
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','bool')).toBe(true)
    const comparison=store.addBlock('if')!
    expect(store.setFunctionValue(comparison,'left',[],fn)).toBe(true)
    expect(store.inputValueType(comparison,'right')).toBe('bool')
  })
  it('function parameters and nested expression paths preserve their declared editor type', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const p=store.addBlock('param',{name:'enabled',dataType:'bool'},fn)!
    const conditional=store.addBlock('if',{},fn)!
    expect(store.setParameterReference(conditional,'left',[],p)).toBe(true)
    expect(store.inputValueType(conditional,'right')).toBe('bool')
    const fn2=store.createFunction()
    const p2=store.addBlock('param',{name:'valid',dataType:'bool'},fn2)!
    expect(store.updateField(fn2,'returnType','int')).toBe(true)
    const variable=store.addBlock('variable',{name:'result',dataType:'int'})!
    expect(store.setFunctionValue(variable,'value',[],fn2)).toBe(true)
    expect(store.inputValueType(variable,'value')).toBe('int')
    expect(store.inputValueType(variable,'value',[`arg_${p2}`])).toBe('bool')
  })
})
