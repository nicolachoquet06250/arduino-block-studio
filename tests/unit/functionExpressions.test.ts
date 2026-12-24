import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import { applyReferenceDrop } from '~/services/fieldReferences'
import { generateArduinoCode } from '~/services/arduinoCode'
import { isFieldFunctionCall } from '#shared/types/blocks'

beforeEach(() => setActivePinia(createPinia()))
describe('function calls as reusable value expressions', () => {
  it('copies a function palette block as a value without creating a statement', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    expect(workspace.updateField(fn,'returnType','int')).toBe(true)
    workspace.renameFunction(fn,'calcul')
    workspace.addBlock('function_return',{value:12},fn)
    const delay=workspace.addBlock('delay')!
    expect(applyReferenceDrop(workspace,{action:'add',key:'function_call'},delay,'ms')).toBe(true)
    expect(workspace.findBlock(delay)?.fields.ms).toEqual({kind:'function',functionId:fn,args:{}})
    expect(workspace.blocks.filter(b=>b.key==='function_call')).toHaveLength(0)
    expect(generateArduinoCode(workspace.blocks)).toContain('delay(constrain(ab_fn_calcul(), 0, 60000));')
  })
  it('copies an existing function call and preserves its argument values', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    expect(workspace.updateField(fn,'returnType','int')).toBe(true)
    const param=workspace.addBlock('param',{name:'quantite'},fn)!
    const source=workspace.addBlock('function_call',{functionId:fn})!
    workspace.updateField(source,`arg_${param}`,14)
    const delay=workspace.addBlock('delay')!
    expect(applyReferenceDrop(workspace,{action:'move',id:source},delay,'ms')).toBe(true)
    const expression=workspace.findBlock(delay)?.fields.ms
    expect(expression).toEqual({kind:'function',functionId:fn,args:{[`arg_${param}`]:14}})
    expect(workspace.findBlock(source)?.fields[`arg_${param}`]).toBe(14)
    workspace.setExpressionValue(delay,'ms',[`arg_${param}`],9)
    expect(workspace.findBlock(source)?.fields[`arg_${param}`]).toBe(14)
  })
  it('allows a function return value in nested operations and another call argument', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const param=workspace.addBlock('param',{name:'x',dataType:'float'},fn)!
    workspace.addBlock('function_return',{value:10},fn)
    const host=workspace.createFunction()
    const ret=workspace.addBlock('function_return',{},host)!
    expect(workspace.setOperationField(ret,'value',[],'op_add',2,3)).toBe(true)
    expect(workspace.setFunctionValue(ret,'value',['right'],fn)).toBe(true)
    expect(workspace.setExpressionValue(ret,'value',['right',`arg_${param}`],4)).toBe(true)
    expect(generateArduinoCode(workspace.blocks)).toContain('return ((2) + (ab_fn_fonction(4)));')
    const caller=workspace.addBlock('function_call',{functionId:fn})!
    expect(workspace.setFunctionValue(caller,`arg_${param}`,[],host)).toBe(true)
    expect(generateArduinoCode(workspace.blocks)).toContain('ab_fn_fonction(ab_fn_fonction_2())')
  })
  it('synchronizes function expression arguments when blueprint parameters change', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const a=workspace.addBlock('param',{name:'alpha'},fn)!
    const target=workspace.addBlock('serial_print')!
    workspace.setFunctionValue(target,'msg',[],fn)
    workspace.setExpressionValue(target,'msg',[`arg_${a}`],31)
    const b=workspace.addBlock('param',{name:'beta'},fn)!
    let expr=workspace.findBlock(target)?.fields.msg
    expect(isFieldFunctionCall(expr) && expr.args[`arg_${b}`]).toBe(0)
    workspace.removeBlock(a)
    expr=workspace.findBlock(target)?.fields.msg
    expect(isFieldFunctionCall(expr) && expr.args[`arg_${a}`]).toBeUndefined()
    expect(generateArduinoCode(workspace.blocks)).toContain('ab_fn_fonction(0)')
  })
  it('updates generated expression calls when a function or parameter is renamed', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    expect(workspace.updateField(fn,'returnType','int')).toBe(true)
    const parameter=workspace.addBlock('param',{name:'longueur'},fn)!
    const ret=workspace.addBlock('function_return',{},fn)!
    workspace.setParameterReference(ret,'value',[],parameter)
    const target=workspace.addBlock('serial_print')!
    workspace.setFunctionValue(target,'msg',[],fn)
    workspace.setExpressionValue(target,'msg',[`arg_${parameter}`],8)
    expect(workspace.renameFunction(fn,'aire')).toBe(true)
    expect(workspace.updateField(parameter,'name','largeur')).toBe(true)
    const cpp=generateArduinoCode(workspace.blocks)
    expect(cpp).toContain('int ab_fn_aire(int largeur)')
    expect(cpp).toContain('Serial.println(ab_fn_aire(8));')
    expect(cpp).toContain('return largeur;')
  })
  it('clears function expressions when their referenced function is deleted', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const output=workspace.addBlock('serial_print')!
    workspace.setFunctionValue(output,'msg',[],fn)
    expect(workspace.removeBlock(fn)).toBe(true)
    expect(workspace.findBlock(output)?.fields.msg).toBe(0)
  })
  it('evaluates a function expression with scoped parameters in the simulator', () => {
    const workspace=useWorkspaceStore()
    const simulator=useSimulatorStore()
    const fn=workspace.createFunction()
    expect(workspace.updateField(fn,'returnType','int')).toBe(true)
    const param=workspace.addBlock('param',{name:'x'},fn)!
    const ret=workspace.addBlock('function_return',{},fn)!
    workspace.setOperationField(ret,'value',[],'op_add',0,1)
    workspace.setParameterReference(ret,'value',['left'],param)
    const delay=workspace.addBlock('delay')!
    workspace.setFunctionValue(delay,'ms',[],fn)
    workspace.setExpressionValue(delay,'ms',[`arg_${param}`],5)
    expect(simulator.readNumber(workspace.findBlock(delay)?.fields.ms)).toBe(6)
  })
  it('evaluates nested returned function values and prevents unlimited recursion', () => {
    const workspace=useWorkspaceStore()
    const simulator=useSimulatorStore()
    const first=workspace.createFunction()
    const firstReturn=workspace.addBlock('function_return',{value:21},first)!
    const second=workspace.createFunction()
    const secondReturn=workspace.addBlock('function_return',{},second)!
    workspace.setFunctionValue(secondReturn,'value',[],first)
    expect(simulator.readNumber(workspace.findBlock(secondReturn)?.fields.value)).toBe(21)
    workspace.setFunctionValue(firstReturn,'value',[],first)
    expect(simulator.readNumber(workspace.findBlock(firstReturn)?.fields.value)).toBe(0)
  })
  it('accepts function expressions in return conditions and scalar fields', () => {
    const workspace=useWorkspaceStore()
    const fn=workspace.createFunction()
    const returned=workspace.addBlock('function_return',{value:7},fn)!
    const host=workspace.createFunction()
    const ret=workspace.addBlock('function_return',{},host)!
    const decision=workspace.addBlock('if',{},host)!
    const delay=workspace.addBlock('delay',{},decision)!
    expect(workspace.setFunctionValue(ret,'value',[],fn)).toBe(true)
    expect(workspace.setFunctionValue(decision,'left',[],fn)).toBe(true)
    expect(workspace.setFunctionValue(delay,'ms',[],fn)).toBe(true)
    expect(workspace.findBlock(returned)).toBeDefined()
    expect(generateArduinoCode(workspace.blocks)).toContain('if (ab_fn_fonction() == 1)')
  })
})
