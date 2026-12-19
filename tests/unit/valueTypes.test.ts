import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { parameterTypes } from '#shared/types/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { applyReferenceDrop } from '~/services/fieldReferences'
import { generateArduinoCode } from '~/services/arduinoCode'

beforeEach(() => setActivePinia(createPinia()))
describe('strict Arduino value type validation', () => {
  it('strict type catalog covers every Arduino parameter and symbol type', () => {
    const store=useWorkspaceStore()
    for (const [i,type] of parameterTypes.entries()) {
      const variable=store.addBlock('variable',{name:`v_${i}`,mode:'init',dataType:type,value:0})!
      const constant=store.addBlock('constant',{name:`c_${i}`,mode:'init',dataType:type,value:0})!
      expect(store.findBlock(variable)?.fields.dataType).toBe(type)
      expect(store.findBlock(constant)?.fields.dataType).toBe(type)
      expect(store.symbolDeclarations('variable')).toContainEqual({name:`v_${i}`,dataType:type})
      expect(store.symbolDeclarations('constant')).toContainEqual({name:`c_${i}`,dataType:type})
    }
    const cpp=generateArduinoCode(store.blocks)
    for(const [i,type] of parameterTypes.entries()) {
      expect(cpp).toContain(`${type} ab_var_v_${i} = 0;`)
      expect(cpp).toContain(`const ${type} ab_const_c_${i} = 0;`)
    }
  })
  it('variable and constant references require identical declared type', () => {
    const store=useWorkspaceStore()
    store.addBlock('variable',{name:'intVar',dataType:'int'})
    store.addBlock('variable',{name:'floatVar',dataType:'float'})
    store.addBlock('constant',{name:'intConst',dataType:'int'})
    store.addBlock('constant',{name:'floatConst',dataType:'float'})
    const target=store.addBlock('variable',{name:'target',dataType:'int'})!
    expect(store.setFieldReference(target,'value','variable','intVar')).toBe(true)
    expect(store.setFieldReference(target,'value','variable','floatVar')).toBe(false)
    expect(store.setFieldReference(target,'value','constant','intConst')).toBe(true)
    expect(store.setFieldReference(target,'value','constant','floatConst')).toBe(false)
    expect(store.findBlock(target)?.fields.value).toMatchObject({name:'intConst'})
  })
  it('every supported type rejects a different type including signed and unsigned', () => {
    const store=useWorkspaceStore()
    for(const [i,type] of parameterTypes.entries()) {
      const other=parameterTypes[(i+1)%parameterTypes.length]!
      store.addBlock('variable',{name:`source_${i}`,dataType:type})
      store.addBlock('variable',{name:`wrong_${i}`,dataType:other})
      const target=store.addBlock('constant',{name:`target_${i}`,dataType:type})!
      expect(store.setFieldReference(target,'value','variable',`source_${i}`)).toBe(true)
      expect(store.setFieldReference(target,'value','variable',`wrong_${i}`)).toBe(false)
    }
  })
  it('palette drop chooses same-type declaration but never substitutes an incompatible dragged block', () => {
    const store=useWorkspaceStore()
    const floatSource=store.addBlock('variable',{name:'premier',dataType:'float'})!
    store.addBlock('variable',{name:'second',dataType:'int'})
    const target=store.addBlock('variable',{name:'destination',dataType:'int'})!
    expect(applyReferenceDrop(store,{action:'add',key:'variable'},target,'value')).toBe(true)
    expect(store.findBlock(target)?.fields.value).toMatchObject({name:'second'})
    expect(applyReferenceDrop(store,{action:'move',id:floatSource},target,'value')).toBe(false)
    expect(store.findBlock(target)?.fields.value).toMatchObject({name:'second'})
  })
  it('return values accept only parameters of their function return type', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const floatP=store.addBlock('param',{name:'fraction',dataType:'float'},fn)!
    const intP=store.addBlock('param',{name:'compte',dataType:'int'},fn)!
    const ret=store.addBlock('function_return',{},fn)!
    expect(store.matchingParametersForField(ret,'value').map(x=>x.id)).toEqual([intP])
    expect(store.setCurrentParameterReference(ret,'value',[],floatP)).toBe(false)
    expect(store.setCurrentParameterReference(ret,'value',[])).toBe(true)
    expect(store.setParameterReference(ret,'value',[],floatP)).toBe(false)
    expect(store.findBlock(ret)?.fields.value).toMatchObject({parameterId:intP})
  })
  it('changing return type is blocked while existing returned references are incompatible', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const param=store.addBlock('param',{name:'fraction',dataType:'float'},fn)!
    const ret=store.addBlock('function_return',{},fn)!
    expect(store.setParameterReference(ret,'value',[],param)).toBe(true)
    expect(store.updateField(fn,'returnType','int')).toBe(false)
    expect(store.functionReturnType(fn)).toBe('float')
    expect(store.findBlock(ret)?.fields.value).toMatchObject({parameterId:param})
  })
  it('only functions returning the destination type can be selected or dropped', () => {
    const store=useWorkspaceStore()
    const floatFn=store.createFunction()
    const intFn=store.createFunction()
    expect(store.updateField(intFn,'returnType','int')).toBe(true)
    const target=store.addBlock('variable',{name:'result',dataType:'int'})!
    expect(store.matchingFunctionsForField(target,'value').map(fn=>fn.id)).toEqual([intFn])
    expect(store.setFunctionValue(target,'value',[],floatFn)).toBe(false)
    expect(applyReferenceDrop(store,{action:'add',key:'function_call'},target,'value')).toBe(true)
    expect(store.findBlock(target)?.fields.value).toMatchObject({functionId:intFn})
    const source=store.addBlock('function_call',{functionId:floatFn})!
    expect(applyReferenceDrop(store,{action:'move',id:source},target,'value')).toBe(false)
  })
  it('call parameters reject references of another type in statement arguments', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    const pInt=store.addBlock('param',{name:'count',dataType:'int'},fn)!
    const pFloat=store.addBlock('param',{name:'distance',dataType:'float'},fn)!
    store.addBlock('variable',{name:'countVar',dataType:'int'})
    store.addBlock('variable',{name:'distanceVar',dataType:'float'})
    const call=store.addBlock('function_call',{functionId:fn})!
    expect(store.setFieldReference(call,`arg_${pInt}`,'variable','countVar')).toBe(true)
    expect(store.setFieldReference(call,`arg_${pInt}`,'variable','distanceVar')).toBe(false)
    expect(store.setFieldReference(call,`arg_${pFloat}`,'variable','distanceVar')).toBe(true)
    expect(store.updateField(call,`arg_${pInt}`,2.5)).toBe(false)
    expect(store.findBlock(call)?.fields[`arg_${pInt}`]).toMatchObject({name:'countVar'})
  })
  it('nested function call argument slots use their own parameter types', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const p=store.addBlock('param',{name:'fraction',dataType:'float'},fn)!
    store.addBlock('variable',{name:'floatVariable',dataType:'float'})
    store.addBlock('variable',{name:'intVariable',dataType:'int'})
    const target=store.addBlock('variable',{name:'result',dataType:'int'})!
    expect(store.setFunctionValue(target,'value',[],fn)).toBe(true)
    expect(store.expectedValueType(target,'value')).toBe('int')
    expect(store.expectedValueType(target,'value',[`arg_${p}`])).toBe('float')
    expect(store.setFieldReference(target,'value','variable','floatVariable',[`arg_${p}`])).toBe(true)
    expect(store.setFieldReference(target,'value','variable','intVariable',[`arg_${p}`])).toBe(false)
    expect(store.findBlock(target)?.fields.value).toMatchObject({args:{[`arg_${p}`]:{name:'floatVariable'}}})
  })
  it('arithmetic operands honor the enclosing typed destination', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const pInt=store.addBlock('param',{name:'count',dataType:'int'},fn)!
    const pFloat=store.addBlock('param',{name:'fraction',dataType:'float'},fn)!
    const ret=store.addBlock('function_return',{},fn)!
    expect(store.setOperationField(ret,'value',[],'op_add',1,2)).toBe(true)
    expect(store.setParameterReference(ret,'value',['left'],pInt)).toBe(true)
    expect(store.setParameterReference(ret,'value',['right'],pFloat)).toBe(false)
    expect(store.setExpressionValue(ret,'value',['right'],1.5)).toBe(false)
    expect(store.setExpressionValue(ret,'value',['right'],3)).toBe(true)
  })
  it('integer float and boolean literals are checked against their destination type', () => {
    const store=useWorkspaceStore()
    const integer=store.addBlock('variable',{name:'whole',dataType:'int'})!
    const real=store.addBlock('variable',{name:'real',dataType:'float'})!
    const boolean=store.addBlock('constant',{name:'flag',dataType:'bool'})!
    expect(store.setExpressionValue(integer,'value',[],1.5)).toBe(false)
    expect(store.setExpressionValue(real,'value',[],1.5)).toBe(true)
    expect(store.setExpressionValue(boolean,'value',[],2)).toBe(false)
    expect(store.setExpressionValue(boolean,'value',[],1)).toBe(true)
    expect(store.findBlock(integer)?.fields.value).toBe(0)
    const defaultConstant=store.addBlock('constant',{name:'enabled'})!
    expect(store.updateField(defaultConstant,'dataType','bool')).toBe(true)
    expect(store.findBlock(defaultConstant)?.fields.value).toBe(0)
  })
  it('symbol and parameter type changes reject incompatible dependent expressions', () => {
    const store=useWorkspaceStore()
    const source=store.addBlock('variable',{name:'count',dataType:'int'})!
    const target=store.addBlock('variable',{name:'destination',dataType:'int'})!
    expect(store.setFieldReference(target,'value','variable','count')).toBe(true)
    expect(store.updateField(source,'dataType','float')).toBe(false)
    expect(store.findBlock(source)?.fields.dataType).toBe('int')
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const param=store.addBlock('param',{name:'index',dataType:'int'},fn)!
    const ret=store.addBlock('function_return',{},fn)!
    expect(store.setParameterReference(ret,'value',[],param)).toBe(true)
    expect(store.updateField(param,'dataType','float')).toBe(false)
    expect(store.functionParameters(fn)[0]?.dataType).toBe('int')
  })
  it('initial expressions are rejected when their declared types do not match', () => {
    const store=useWorkspaceStore()
    const source=store.addBlock('variable',{name:'decimal',dataType:'float'})!
    const before=store.blockCount
    const wrong=store.addBlock('variable',{name:'target',dataType:'int',
      value:{kind:'reference',symbol:'variable',mode:'use',name:'decimal'}})
    expect(wrong).toBeNull()
    expect(store.blockCount).toBe(before)
    const floatFn=store.createFunction()
    const intFn=store.createFunction()
    expect(store.updateField(intFn,'returnType','int')).toBe(true)
    expect(store.addBlock('function_return',{value:{kind:'function',functionId:floatFn,args:{}}},intFn)).toBeNull()
    expect(store.findBlock(source)).toBeDefined()
  })
  it('all function return types are emitted exactly in C++ signatures', () => {
    const store=useWorkspaceStore()
    for(const type of parameterTypes) {
      const fn=store.createFunction()
      expect(store.updateField(fn,'returnType',type)).toBe(true)
      expect(store.addBlock('function_return',{value:0},fn)).not.toBeNull()
    }
    const code=generateArduinoCode(store.blocks)
    for(const [i,type] of parameterTypes.entries()) {
      const name=i===0?'fonction':`fonction_${i+1}`
      expect(code).toContain(`${type} ab_fn_${name}()`)
    }
  })
  it('expression validators block mismatched raw JSON and preserve previous value', () => {
    const store=useWorkspaceStore()
    const fn=store.createFunction()
    expect(store.updateField(fn,'returnType','int')).toBe(true)
    const ret=store.addBlock('function_return',{value:7},fn)!
    const floatFn=store.createFunction()
    const bad={kind:'function',functionId:floatFn,args:{}} as const
    expect(store.setExpressionValue(ret,'value',[],bad)).toBe(false)
    expect(store.updateField(ret,'value',bad)).toBe(false)
    expect(store.findBlock(ret)?.fields.value).toBe(7)
  })
})
