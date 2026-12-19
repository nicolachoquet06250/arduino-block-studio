import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { blockDefinitions } from '#shared/data/blocks'
import { applyReferenceDrop } from '~/services/fieldReferences'
import { newOperation } from '~/services/operations'
import { generateArduinoCode } from '~/services/arduinoCode'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import type { OperationKey } from '#shared/types/blocks'

beforeEach(() => setActivePinia(createPinia()))
describe('arithmetic operations and expression integration', () => {
  it('registers five arithmetic palette blocks with two numeric operands', () => {
    expect(['op_add','op_subtract','op_multiply','op_divide','op_modulo'].map(k => blockDefinitions[k as OperationKey].category)).toEqual(Array(5).fill('math'))
    const store=useWorkspaceStore()
    const id=store.addBlock('op_divide')!
    expect(store.findBlock(id)?.fields).toMatchObject({left:0,right:1})
  })
  it('copies an operation into a value slot without moving its source', () => {
    const store=useWorkspaceStore()
    const op=store.addBlock('op_multiply',{left:3,right:4})!
    const delay=store.addBlock('delay')!
    expect(applyReferenceDrop(store,{action:'move',id:op},delay,'ms')).toBe(true)
    expect(store.findBlock(delay)?.fields.ms).toEqual({kind:'operation',operator:'*',left:3,right:4})
    expect(store.findBlock(op)?.fields.left).toBe(3)
    expect(store.blockCount).toBe(2)
    expect(store.setExpressionValue(delay,'ms',['left'],9)).toBe(true)
    expect(store.findBlock(op)?.fields.left).toBe(3)
  })
  it('inserts nested arithmetic and edits both operands', () => {
    const store=useWorkspaceStore()
    const delay=store.addBlock('delay')!
    expect(applyReferenceDrop(store,{action:'add',key:'op_add'},delay,'ms')).toBe(true)
    expect(store.setOperationField(delay,'ms',['right'],'op_multiply',3,4)).toBe(true)
    expect(store.setExpressionValue(delay,'ms',['left'],2)).toBe(true)
    expect(store.findBlock(delay)?.fields.ms).toEqual({kind:'operation',operator:'+',left:2,right:{kind:'operation',operator:'*',left:3,right:4}})
    expect(store.setOperationField(delay,'ms',['left','left'],'op_subtract')).toBe(false)
    expect(store.setExpressionValue(delay,'ms',['right','left'],5)).toBe(true)
  })
  it('accepts declared variables and constants as nested arithmetic operands', () => {
    const store=useWorkspaceStore()
    store.addBlock('variable',{mode:'init',name:'counter',value:5})
    store.addBlock('constant',{mode:'init',name:'factor',value:2})
    const id=store.addBlock('analog_write')!
    expect(applyReferenceDrop(store,{action:'add',key:'op_add'},id,'val')).toBe(true)
    expect(applyReferenceDrop(store,{action:'add',key:'variable'},id,'val',['left'])).toBe(true)
    expect(applyReferenceDrop(store,{action:'add',key:'constant'},id,'val',['right'])).toBe(true)
    expect(store.findBlock(id)?.fields.val).toEqual({kind:'operation',operator:'+',left:{kind:'reference',symbol:'variable',mode:'use',name:'counter'},right:{kind:'reference',symbol:'constant',mode:'use',name:'factor'}})
    expect(generateArduinoCode(store.blocks)).toContain('ab_var_counter')
  })
  it('generates arithmetic with precedence, parentheses, and numeric clamping', () => {
    const store=useWorkspaceStore()
    const delay=store.addBlock('delay')!
    store.setOperationField(delay,'ms',[],'op_add',2,3)
    store.setOperationField(delay,'ms',['right'],'op_multiply',4,5)
    const output=generateArduinoCode(store.blocks)
    expect(output).toContain('delay(constrain(((2) + (((4) * (5)))), 0, 60000));')
  })
  it('makes divide and modulo by zero safe in generated C++', () => {
    const store=useWorkspaceStore()
    const delay=store.addBlock('delay')!
    const serial=store.addBlock('serial_print')!
    store.setOperationField(delay,'ms',[],'op_divide',99,0)
    store.setOperationField(serial,'msg',[],'op_modulo',7,0)
    const output=generateArduinoCode(store.blocks)
    expect(output).toContain('== 0 ? 0 :')
    expect(output).toContain('(float)')
    expect(output).toContain('(long)')
    expect(output).toContain('Serial.println(')
  })
  it('computes addition subtraction multiplication division and modulo in the simulator', () => {
    const sim=useSimulatorStore()
    for(const [key,expected] of [['op_add',13],['op_subtract',7],['op_multiply',30],['op_divide',10/3],['op_modulo',1]] as const) {
      expect(sim.readNumber(newOperation(key,10,3))).toBeCloseTo(expected)
    }
    expect(sim.readNumber(newOperation('op_divide',12,0))).toBe(0)
    expect(sim.readNumber(newOperation('op_modulo',12,0))).toBe(0)
    expect(sim.readNumber(newOperation('op_modulo',9.8,3))).toBe(0)
  })
  it('evaluates nested arithmetic using current simulated variable values', () => {
    const sim=useSimulatorStore()
    sim.execute({id:'v',key:'variable',parentId:null,fields:{mode:'init',name:'total',value:7},children:[]})
    sim.execute({id:'c',key:'constant',parentId:null,fields:{mode:'init',name:'offset',value:5},children:[]})
    const refVar={kind:'reference',symbol:'variable',mode:'use',name:'total'} as const
    const refConst={kind:'reference',symbol:'constant',mode:'use',name:'offset'} as const
    const expr={kind:'operation',operator:'*',left:{kind:'operation',operator:'+',left:refVar,right:refConst},right:2} as const
    expect(sim.readNumber(expr)).toBe(24)
    expect(sim.matchesCondition({id:'i',key:'if',parentId:null,fields:{left:expr,operator:'>',right:20},children:[]})).toBe(true)
    sim.execute({id:'out',key:'analog_write',parentId:null,fields:{pin:9,val:expr},children:[]})
    expect(sim.led9).toBe(24)
  })
  it('rejects invalid arithmetic drop locations or undefined symbol operands', () => {
    const store=useWorkspaceStore()
    const id=store.addBlock('variable',{mode:'init',name:'score'})!
    const matrix=store.addBlock('matrix_custom')!
    expect(applyReferenceDrop(store,{action:'add',key:'op_add'},id,'name')).toBe(false)
    expect(applyReferenceDrop(store,{action:'add',key:'op_add'},matrix,'grid')).toBe(false)
    const target=store.addBlock('delay')!
    expect(store.setExpressionValue(target,'ms',[],{kind:'operation',operator:'+',left:{kind:'reference',mode:'use',symbol:'variable',name:'notDeclared'},right:3})).toBe(false)
    expect(store.setOperationField(target,'ms',['left'],'op_add')).toBe(false)
  })
  it('serializes arithmetic expressions in serial output and matrix index', () => {
    const store=useWorkspaceStore()
    const out=store.addBlock('serial_print')!
    store.setOperationField(out,'msg',[],'op_subtract',8,3)
    const matrix=store.addBlock('matrix_draw')!
    store.setOperationField(matrix,'pattern',[],'op_modulo',9,7)
    const output=generateArduinoCode(store.blocks)
    expect(output).toContain('Serial.println(((8) - (3)))')
    expect(output).toContain('matrix_Selection_1[7][8]')
    expect(output).toContain('constrain(')
    const sim=useSimulatorStore()
    sim.execute(store.findBlock(out)!)
    expect(sim.serialLines.at(-1)).toBe('5')
    sim.execute(store.findBlock(matrix)!)
    expect(sim.matrixName).toBe('Triste')
  })
})
