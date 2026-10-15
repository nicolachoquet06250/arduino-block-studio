import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import { useSimulationClock } from '@/composables/useSimulationClock'
import { generateArduinoCode } from '@/services/arduinoCode'
import { applyReferenceDrop } from '@/services/fieldReferences'

beforeEach(() => { setActivePinia(createPinia()); vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })
describe('user-defined functions and arguments', () => {

  it('emits blueprint parameter names in function signatures and nested return expressions after rename', () => {
    const store = useWorkspaceStore()
    const fn = store.createFunction()
    store.renameFunction(fn, 'calculer')
    const param = store.addBlock('param', {name:'temperature',dataType:'float'}, fn)!
    const returned = store.addBlock('function_return', {}, fn)!
    expect(store.setOperationField(returned, 'value', [], 'op_add', 0, 2)).toBe(true)
    expect(store.setParameterReference(returned, 'value', ['left'], param)).toBe(true)
    const oldCode = generateArduinoCode(store.blocks)
    expect(oldCode).toContain('float ab_fn_calculer(float temperature);')
    expect(oldCode).toContain('float ab_fn_calculer(float temperature) {')
    expect(oldCode).toContain('return ((temperature) + (2));')
    expect(oldCode).not.toContain('ab_param_')
    expect(store.updateField(param, 'name', 'mesure')).toBe(true)
    const code = generateArduinoCode(store.blocks)
    expect(code).toContain('float ab_fn_calculer(float mesure);')
    expect(code).toContain('return ((mesure) + (2));')
    expect(code).not.toContain('float ab_fn_calculer(float temperature)')
    expect(store.findBlock(returned)?.fields.value).toMatchObject({left:{kind:'parameter',parameterId:param}})
  })
  it('keeps identically named parameters scoped to each generated C++ function', () => {
    const store = useWorkspaceStore()
    const first = store.createFunction()
    store.renameFunction(first, 'firstFn')
    store.updateField(first, 'returnType', 'int')
    const firstParam = store.addBlock('param', {name:'taille'}, first)!
    const firstReturn = store.addBlock('function_return', {}, first)!
    store.setParameterReference(firstReturn,'value',[],firstParam)
    const second = store.createFunction()
    store.renameFunction(second, 'secondFn')
    store.updateField(second, 'returnType', 'int')
    const secondParam = store.addBlock('param', {name:'taille'}, second)!
    const secondReturn = store.addBlock('function_return', {}, second)!
    store.setParameterReference(secondReturn,'value',[],secondParam)
    const code = generateArduinoCode(store.blocks)
    expect(code).toContain('int ab_fn_firstFn(int taille) {\n  return taille;')
    expect(code).toContain('int ab_fn_secondFn(int taille) {\n  return taille;')
    expect(code).not.toContain('ab_param_')
  })
  it('rejects invalid C++ parameter identifiers and reserved Arduino or C++ names', () => {
    const store = useWorkspaceStore()
    const fn = store.createFunction()
    const id = store.addBlock('param', {name:'correct'}, fn)!
    for (const invalid of ['return','class','float','unsigned','HIGH','Serial','a b','2invalid','__reserved','_Upper','été']) {
      expect(store.updateField(id,'name',invalid)).toBe(false)
      expect(store.findBlock(id)?.fields.name).toBe('correct')
    }
    expect(store.updateField(id,'name','largeur_2')).toBe(true)
    expect(generateArduinoCode(store.blocks)).toContain('int largeur_2')
    const normalized = store.addBlock('param', {name:'return'}, fn)!
    expect(store.findBlock(normalized)?.fields.name).toBe('parametre')
  })


  it('supports expanded Arduino parameter types in generated function signatures', () => {
    const store = useWorkspaceStore()
    const fn = store.createFunction()
    const types = ['byte','char','short','unsigned short','int','unsigned int','long','unsigned long','float','double','bool'] as const
    for (const type of types) {
      const id = store.addBlock('param',{name:`arg_${type.replace(' ','_')}`,dataType:type},fn)!
      expect(store.findBlock(id)?.fields.dataType).toBe(type)
    }
    const code=generateArduinoCode(store.blocks)
    for (const type of types) expect(code).toContain(`${type} arg_${type.replace(' ','_')}`)
    expect(store.functionParameters(fn).map(p=>p.dataType)).toEqual([...types])
  })
  it('rejects unsupported parameter types without changing declarations', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const id=store.addBlock('param',{name:'value',dataType:'int'},fn)!
    expect(store.updateField(id,'dataType','String')).toBe(false)
    expect(store.updateField(id,'dataType','double')).toBe(true)
    expect(store.functionParameters(fn)[0]?.dataType).toBe('double')
  })
  it('uses implicit definition mode for direct parameter blocks and use mode in nested functions', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const definition=store.addBlock('param',{name:'target'},fn)!
    const inner=store.addBlock('if',{},fn)!
    const usage=store.addBlock('param',{},inner)!
    expect(store.findBlock(definition)?.fields.usage).toBeUndefined()
    expect(store.findBlock(usage)?.fields.usage).toBe('use')
    expect(store.findBlock(usage)?.fields.parameterId).toBe(definition)
    expect(store.functionParameters(fn)).toHaveLength(1)
    expect(store.addBlock('param',{},store.createFunction())).not.toBeNull()
    const emptyFn=store.createFunction()
    const nested=store.addBlock('if',{},emptyFn)!
    expect(store.addBlock('param',{},nested)).toBeNull()
  })
  it('accepts parameter references from palette and existing blocks in return values', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const declaration=store.addBlock('param',{name:'length'},fn)!
    const returned=store.addBlock('function_return',{},fn)!
    expect(applyReferenceDrop(store,{action:'add',key:'param'},returned,'value')).toBe(true)
    expect(store.findBlock(returned)?.fields.value).toEqual({kind:'parameter',functionId:fn,parameterId:declaration})
    const second=store.addBlock('param',{name:'width'},fn)!
    expect(store.setCurrentParameterReference(returned,'value',[],second)).toBe(true)
    expect(store.findBlock(returned)?.fields.value).toMatchObject({parameterId:second})
    expect(applyReferenceDrop(store,{action:'move',id:declaration},returned,'value')).toBe(true)
    expect(store.findBlock(returned)?.fields.value).toMatchObject({parameterId:declaration})
    expect(generateArduinoCode(store.blocks)).toContain('return length;')
  })
  it('lets a usage parameter switch among declared parameters without manual mode selection', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const first=store.addBlock('param',{name:'one'},fn)!
    const second=store.addBlock('param',{name:'two'},fn)!
    const branch=store.addBlock('if',{},fn)!
    const usage=store.addBlock('param',{},branch)!
    expect(store.updateField(usage,'parameterId',second)).toBe(true)
    expect(store.findBlock(usage)?.fields.parameterId).toBe(second)
    expect(store.updateField(usage,'parameterId','unknown')).toBe(false)
    const returned=store.addBlock('function_return',{},fn)!
    expect(applyReferenceDrop(store,{action:'move',id:usage},returned,'value')).toBe(true)
    expect(store.findBlock(returned)?.fields.value).toEqual({kind:'parameter',functionId:fn,parameterId:second})
    expect(store.functionParameters(fn).map(p=>p.id)).toEqual([first,second])
  })
  it('accepts variable and constant references as return values', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const ret=store.addBlock('function_return',{},fn)!
    store.addBlock('variable',{name:'counter',mode:'init',value:4},fn)
    store.addBlock('constant',{name:'limit',mode:'init',value:12},fn)
    expect(applyReferenceDrop(store,{action:'add',key:'variable'},ret,'value')).toBe(true)
    expect(store.findBlock(ret)?.fields.value).toMatchObject({kind:'reference',symbol:'variable',name:'counter',mode:'use'})
    expect(applyReferenceDrop(store,{action:'add',key:'constant'},ret,'value')).toBe(true)
    expect(store.findBlock(ret)?.fields.value).toMatchObject({kind:'reference',symbol:'constant',name:'limit',mode:'use'})
  })
  it('emits one explicit trailing return without a redundant fallback', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    store.addBlock('function_return',{value:42},fn)
    const code=generateArduinoCode(store.blocks)
    const chunk=code.slice(code.indexOf('float ab_fn_'),code.indexOf('void setup()'))
    expect(chunk).toContain('return 42;')
    expect(chunk).not.toContain('return 0;')
    expect((chunk.match(/return 42;/g)??[])).toHaveLength(1)
  })
  it('keeps a fallback return when a conditional return can be skipped', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const condition=store.addBlock('if',{},fn)!
    store.addBlock('function_return',{value:10},condition)
    const code=generateArduinoCode(store.blocks)
    const chunk=code.slice(code.indexOf('float ab_fn_'),code.indexOf('void setup()'))
    expect(chunk).toContain('return 10;')
    expect(chunk).toContain('return 0;')
  })

  it('refuses duplicate parameter names and invalid function selection', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const a=store.addBlock('param',{name:'x'},fn)!
    const b=store.addBlock('param',{name:'x'},fn)!
    expect(store.functionParameters(fn).map(p=>p.name)).toEqual(['x','x_2'])
    expect(store.updateField(b,'name','x')).toBe(false)
    expect(store.updateField(a,'name','changed')).toBe(true)
    expect(store.updateField(a,'name','')).toBe(false)
    expect(store.renameFunction(fn,'setup')).toBe(true)
    expect(store.findBlock(fn)?.fields.name).toBe('setup_2')
  })
  it('keeps parameter references scoped through nested condition branches', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const param=store.addBlock('param',{name:'x'},fn)!
    const ifId=store.addBlock('if',{},fn)!
    const nested=store.addBlock('delay',{},ifId)!
    expect(store.setParameterReference(nested,'ms',[],param)).toBe(true)
    expect(store.setOperationField(nested,'ms',['left'],'op_add')).toBe(false)
    expect(store.setOperationField(nested,'ms',[],'op_add',0,2)).toBe(true)
    expect(store.setParameterReference(nested,'ms',['left'],param)).toBe(true)
    expect(store.findBlock(nested)?.fields.ms).toMatchObject({left:{kind:'parameter',parameterId:param}})
  })
  it('selecting setup preserves function definitions and loading examples resets tabs', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    store.addBlock('delay',{},fn)
    expect(store.selectFunction(null)).toBe(true)
    expect(store.functions).toHaveLength(1)
    store.loadExample('blink')
    expect(store.activeFunctionId).toBeNull()
    expect(store.functions).toHaveLength(0)
    expect(store.blocks.map(b=>b.key)).toEqual(['setup','loop'])
  })
  it('does not allow moving parameter declarations or function roots between containers', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const p=store.addBlock('param',{},fn)!
    const loop=store.addBlock('loop')!
    expect(store.moveBlock(p,loop)).toBe(false)
    expect(store.moveBlock(fn,loop)).toBe(false)
    expect(store.findBlock(p)?.parentId).toBe(fn)
  })
  it('does not expose non-existent argument names as valid call fields', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const call=store.addBlock('function_call',{functionId:fn})!
    expect(store.updateField(call,'arg_fake',1)).toBe(false)
    expect(store.setExpressionValue(call,'arg_fake',[],2)).toBe(false)
    const p=store.addBlock('param',{},fn)!
    expect(store.updateField(call,`arg_${p}`,4)).toBe(true)
  })

  it('keeps the setup tab selected by default and manages unique function names', () => {
    const store=useWorkspaceStore()
    expect(store.activeFunctionId).toBeNull()
    expect(store.functions).toHaveLength(0)
    const a=store.createFunction()
    const b=store.createFunction()
    expect(store.activeFunctionId).toBe(b)
    expect(store.functions.map(fn=>fn.fields.name)).toEqual(['fonction','fonction_2'])
    expect(store.renameFunction(a,'calcul')).toBe(true)
    expect(store.renameFunction(b,'calcul')).toBe(true)
    expect(store.findBlock(b)?.fields.name).toBe('calcul_2')
    expect(store.selectFunction(null)).toBe(true)
    expect(store.activeFunctionId).toBeNull()
    expect(store.selectFunction('missing')).toBe(false)
  })
  it('synchronizes function call arguments by stable parameter ids on add rename and remove', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const call=store.addBlock('function_call', {functionId:fn})!
    const param=store.addBlock('param',{name:'temperature'},fn)!
    expect(store.findBlock(call)?.fields[`arg_${param}`]).toBe(0)
    expect(store.updateField(call,`arg_${param}`,42)).toBe(true)
    expect(store.updateField(param,'name','valeur')).toBe(true)
    expect(store.functionParameters(fn)).toMatchObject([{id:param,name:'valeur'}])
    expect(store.findBlock(call)?.fields[`arg_${param}`]).toBe(42)
    const second=store.addBlock('param',{name:'poids'},fn)!
    expect(store.findBlock(call)?.fields[`arg_${second}`]).toBe(0)
    expect(store.removeBlock(param)).toBe(true)
    expect(store.findBlock(call)?.fields[`arg_${param}`]).toBeUndefined()
    expect(store.findBlock(call)?.fields[`arg_${second}`]).toBe(0)
  })
  it('limits param and return to valid function scopes and removes calls when a function is deleted', () => {
    const store=useWorkspaceStore()
    expect(store.addBlock('param')).toBeNull()
    expect(store.addBlock('function_return')).toBeNull()
    const fn=store.createFunction()
    const scope=store.addBlock('if',{},fn)!
    expect(store.addBlock('param',{},scope)).toBeNull()
    expect(store.addBlock('function_return',{},scope)).not.toBeNull()
    const call=store.addBlock('function_call')!
    expect(store.deleteFunction(fn)).toBe(true)
    expect(store.findBlock(call)).toBeUndefined()
    expect(store.activeFunctionId).toBeNull()
    expect(store.deleteFunction(fn)).toBe(false)
  })
  it('copies a parameter as a value within its function and refuses foreign scopes', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const param=store.addBlock('param',{name:'distance'},fn)!
    const delay=store.addBlock('delay',{},fn)!
    expect(applyReferenceDrop(store,{action:'move',id:param},delay,'ms')).toBe(true)
    expect(store.findBlock(delay)?.fields.ms).toEqual({kind:'parameter',functionId:fn,parameterId:param})
    expect(store.findBlock(param)?.key).toBe('param')
    const external=store.addBlock('delay')!
    expect(applyReferenceDrop(store,{action:'move',id:param},external,'ms')).toBe(false)
    const other=store.createFunction()
    const foreign=store.addBlock('delay',{},other)!
    expect(store.setParameterReference(foreign,'ms',[],param)).toBe(false)
  })
  it('passes parameters into nested arithmetic and generated Arduino function signatures', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    store.renameFunction(fn,'calcul')
    const param=store.addBlock('param',{name:'x',dataType:'float'},fn)!
    const output=store.addBlock('function_return',{},fn)!
    store.setOperationField(output,'value',[],'op_multiply',1,2)
    expect(store.setParameterReference(output,'value',['left'],param)).toBe(true)
    const call=store.addBlock('function_call',{functionId:fn})!
    store.updateField(call,`arg_${param}`,12)
    const code=generateArduinoCode(store.blocks)
    expect(code).toContain('float ab_fn_calcul(float x)')
    expect(code).toContain('ab_fn_calcul(12);')
    expect(code).toContain('return ((x) * (2));')
    expect(code).toContain('return ((')
    expect(code).not.toContain('void loop() {\n  ab_param')
  })
  it('switches a function call to a different signature with matching argument inputs', () => {
    const store=useWorkspaceStore()
    const first=store.createFunction()
    const p1=store.addBlock('param',{name:'a'},first)!
    const second=store.createFunction()
    const p2=store.addBlock('param',{name:'b'},second)!
    const p3=store.addBlock('param',{name:'c'},second)!
    const call=store.addBlock('function_call',{functionId:first})!
    store.updateField(call,`arg_${p1}`,99)
    expect(store.updateField(call,'functionId',second)).toBe(true)
    expect(store.findBlock(call)?.fields).toEqual({functionId:second,[`arg_${p2}`]:0,[`arg_${p3}`]:0})
    expect(store.updateField(call,'functionId','missing')).toBe(false)
  })
  it('executes setup function calls with parameter values and stops at return', () => {
    const store=useWorkspaceStore()
    const sim=useSimulatorStore()
    const fn=store.createFunction()
    const param=store.addBlock('param',{name:'nombre'},fn)!
    const display=store.addBlock('serial_print',{},fn)!
    expect(store.setParameterReference(display,'msg',[],param)).toBe(true)
    store.addBlock('function_return',{value:6},fn)
    store.addBlock('serial_print',{msg:'should not print'},fn)
    const setup=store.addBlock('setup')!
    const call=store.addBlock('function_call',{functionId:fn},setup)!
    expect(store.updateField(call,`arg_${param}`,55)).toBe(true)
    const scope=effectScope()
    const clock=scope.run(()=>useSimulationClock())!
    clock.start()
    expect(sim.serialLines).toContain('55')
    expect(sim.serialLines).not.toContain('should not print')
    clock.stop()
    scope.stop()
  })
  it('executes scheduled loop function calls without leaking parameter scopes', () => {
    const store=useWorkspaceStore()
    const sim=useSimulatorStore()
    const fn=store.createFunction()
    const param=store.addBlock('param',{name:'nombre'},fn)!
    const display=store.addBlock('serial_print',{},fn)!
    store.setParameterReference(display,'msg',[],param)
    store.addBlock('function_return',{value:1},fn)
    const loop=store.addBlock('loop')!
    const call=store.addBlock('function_call',{functionId:fn},loop)!
    store.updateField(call,`arg_${param}`,71)
    const scope=effectScope()
    const clock=scope.run(()=>useSimulationClock())!
    clock.start()
    vi.advanceTimersByTime(100)
    expect(sim.serialLines).toContain('71')
    clock.stop()
    scope.stop()
    expect(sim.readNumber({kind:'parameter',functionId:fn,parameterId:param})).toBe(0)
  })
})
