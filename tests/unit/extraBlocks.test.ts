import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import { applyReferenceDrop } from '@/services/fieldReferences'
import { generateArduinoCode } from '@/services/arduinoCode'
import { makeBuiltin } from '@/services/builtins'

beforeEach(() => { setActivePinia(createPinia()) })
describe('advanced Arduino blocks', () => {
  it('advanced blocks: analog reading drops into typed values and updates simulator', () => {
    const w = useWorkspaceStore()
    const id = w.addBlock('variable', { mode:'init', name:'sonde', dataType:'int', value:0 })!
    expect(applyReferenceDrop(w, {action:'add', key:'analog_read'}, id, 'value')).toBe(true)
    const result = w.findBlock(id)!
    const simulator = useSimulatorStore()
    simulator.potValue = 820
    expect(simulator.readNumber(result.fields.value)).toBe(820)
    expect(generateArduinoCode(w.blocks)).toContain('ab_var_sonde = analogRead(A0);')
  })
  it('advanced blocks: digital reading returns typed boolean and supports pullups', () => {
    const w = useWorkspaceStore()
    const id = w.addBlock('variable', { mode:'init', name:'bouton', dataType:'bool', value:0 })!
    expect(applyReferenceDrop(w, {action:'add',key:'digital_read'},id,'value')).toBe(true)
    const sim = useSimulatorStore()
    sim.setDigitalInput(2,true)
    expect(sim.readNumber(w.findBlock(id)!.fields.value)).toBe(1)
    sim.setDigitalInput(2,false)
    expect(sim.readNumber(w.findBlock(id)!.fields.value)).toBe(0)
    expect(generateArduinoCode(w.blocks)).toContain('digitalRead(2) == HIGH')
    expect(w.updateField(id,'value',makeBuiltin('digital_read',{pin:2,mode:'inverse'}))).toBe(true)
    expect(sim.readNumber(w.findBlock(id)!.fields.value)).toBe(1)
    expect(generateArduinoCode(w.blocks)).toContain('digitalRead(2) == LOW')
    const pin = w.addBlock('pin_mode', {pin:2,mode:'INPUT_PULLUP'})!
    expect(generateArduinoCode(w.blocks)).toContain('pinMode(2, INPUT_PULLUP);')
    expect(w.findBlock(pin)?.fields.mode).toBe('INPUT_PULLUP')
  })
  it('advanced blocks: for loop generates a scoped counter and rejects zero steps', () => {
    const w = useWorkspaceStore()
    const loop = w.addBlock('for_loop', {start:0,end:10,step:2,mode:'croissant'})!
    const print = w.addBlock('serial_print', { msg:'hello' }, loop)!
    expect(applyReferenceDrop(w,{action:'move',id:loop},print,'msg')).toBe(true)
    expect(w.updateField(loop,'step',0)).toBe(false)
    const code=generateArduinoCode(w.blocks)
    expect(code).toContain('for (long ab_i_')
    expect(code).toContain('Serial.println(ab_i_')
    expect(code).toContain('+= ab_step_')
    expect(code).toContain('if (ab_step_')
    const fn = w.addBlock('function_def',{name:'counterFn',returnType:'int'})!
    const repeated = w.addBlock('for_loop',{start:0,end:3,step:1,mode:'croissant'},fn)!
    const output = w.addBlock('serial_print',{msg:'none'},repeated)!
    expect(w.setBuiltinField(output,'msg',[],makeBuiltin('for_counter',{loopId:repeated}))).toBe(true)
    const sim = useSimulatorStore()
    sim.executeValueCall({kind:'function',functionId:fn,args:{}})
    expect(sim.serialLines.slice(-3)).toEqual(['0','1','2'])
    expect(w.updateField(repeated,'mode','decroissant')).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('-abs((long)(1))')
  })
  it('advanced blocks: while and do while generate nested statement blocks', () => {
    const w = useWorkspaceStore()
    const loop = w.addBlock('while_loop', {mode:'while',condition:1})!
    w.addBlock('digital_write',{pin:13,state:'HIGH'},loop)
    expect(generateArduinoCode(w.blocks)).toContain('while (1) {')
    expect(w.updateField(loop,'mode','do_while')).toBe(true)
    const code=generateArduinoCode(w.blocks)
    expect(code).toContain('do {')
    expect(code).toContain('} while (1);')
    expect(code).toContain('digitalWrite(13, HIGH);')
    const fn=w.addBlock('function_def',{name:'whileFn',returnType:'int'})!
    w.addBlock('variable',{mode:'init',name:'running',dataType:'bool',value:1},fn)
    const inner=w.addBlock('while_loop',{mode:'while',condition:1},fn)!
    expect(w.setFieldReference(inner,'condition','variable','running')).toBe(true)
    w.addBlock('serial_print',{msg:'once'},inner)
    w.addBlock('variable',{mode:'assign',name:'running',value:0},inner)
    const sim=useSimulatorStore()
    sim.executeValueCall({kind:'function',functionId:fn,args:{}})
    expect(sim.serialLines.filter(x=>x==='once')).toHaveLength(1)
    expect(w.updateField(inner,'mode','do_while')).toBe(true)
    sim.executeValueCall({kind:'function',functionId:fn,args:{}})
    expect(sim.serialLines.filter(x=>x==='once')).toHaveLength(2)
  })
  it('advanced blocks: comparison expressions preserve boolean return type', () => {
    const w = useWorkspaceStore()
    const bool = w.addBlock('variable',{mode:'init',name:'compare',dataType:'bool',value:0})!
    const numeric = w.addBlock('variable',{mode:'init',name:'numeric',dataType:'int',value:0})!
    expect(applyReferenceDrop(w,{action:'add',key:'op_compare'},bool,'value')).toBe(true)
    expect(applyReferenceDrop(w,{action:'add',key:'op_compare'},numeric,'value')).toBe(false)
    expect(generateArduinoCode(w.blocks)).toContain('(0 == 1)')
    expect(useSimulatorStore().readNumber(w.findBlock(bool)!.fields.value)).toBe(0)
  })
  it('advanced blocks: boolean logic composes nested comparisons with short circuit', () => {
    const w=useWorkspaceStore()
    const bool=w.addBlock('variable',{mode:'init',name:'logic',dataType:'bool',value:0})!
    expect(w.setBuiltinField(bool,'value',[],{
      kind:'builtin',key:'op_logic',args:{mode:'and',left:makeBuiltin('op_compare',{left:2,operator:'>',right:1}),right:1},
    })).toBe(true)
    const code=generateArduinoCode(w.blocks)
    expect(code).toContain('&&')
    expect(code).toContain('2 > 1')
    expect(useSimulatorStore().readNumber(w.findBlock(bool)!.fields.value)).toBe(1)
    expect(w.updateField(bool,'value',makeBuiltin('op_logic',{mode:'not',left:1,right:0}))).toBe(true)
    expect(useSimulatorStore().readNumber(w.findBlock(bool)!.fields.value)).toBe(0)
  })
  it('advanced blocks: map preserves integer and decimal precision with helpers', () => {
    const w=useWorkspaceStore()
    const scalar=w.addBlock('variable',{mode:'init',name:'mapped',dataType:'long',value:0})!
    expect(w.setBuiltinField(scalar,'value',[],makeBuiltin('op_map'))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('map(512, 0, 1023, 0, 255)')
    expect(useSimulatorStore().readNumber(w.findBlock(scalar)!.fields.value)).toBe(127)
    const dec=w.addBlock('variable',{mode:'init',name:'decimal',dataType:'float',value:0})!
    expect(w.setBuiltinField(dec,'value',[],makeBuiltin('op_map',{mode:'float',value:2.5,inMin:0,inMax:5,outMin:0,outMax:100}))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('ab_mapFloat(2.5, 0, 5, 0, 100)')
    expect(generateArduinoCode(w.blocks).match(/float ab_mapFloat\(/g)).toHaveLength(1)
    expect(useSimulatorStore().readNumber(w.findBlock(dec)!.fields.value)).toBe(50)
    const dbl=w.addBlock('variable',{mode:'init',name:'precision',dataType:'double',value:0})!
    expect(w.setBuiltinField(dbl,'value',[],makeBuiltin('op_map',{mode:'double'}))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('double ab_mapDouble(')
  })
  it('advanced blocks: millis returns unsigned long elapsed and current time', () => {
    const w=useWorkspaceStore()
    const id=w.addBlock('variable',{mode:'init',name:'temps',dataType:'unsigned long',value:0})!
    expect(w.setBuiltinField(id,'value',[],makeBuiltin('time_millis',{mode:'elapsed',from:0}))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('millis() - (unsigned long)(0)')
    expect(useSimulatorStore().readNumber(w.findBlock(id)!.fields.value)).toBeGreaterThanOrEqual(0)
  })
  it('advanced blocks: serial input supports available and byte reads', () => {
    const sim=useSimulatorStore()
    sim.serialInput='1'
    sim.sendSerial()
    expect(sim.readNumber(makeBuiltin('serial_read',{mode:'available'}))).toBe(1)
    expect(sim.readNumber(makeBuiltin('serial_read',{mode:'read'}))).toBe(49)
    expect(sim.readNumber(makeBuiltin('serial_read',{mode:'read'}))).toBe(-1)
    expect(sim.readNumber(makeBuiltin('serial_read',{mode:'available'}))).toBe(0)
    const w=useWorkspaceStore()
    const b=w.addBlock('variable',{mode:'init',name:'serialOk',dataType:'bool',value:0})!
    expect(w.setBuiltinField(b,'value',[],makeBuiltin('serial_read',{mode:'available'}))).toBe(true)
    expect(generateArduinoCode(w.blocks)).toContain('Serial.available() > 0')
  })
  it('advanced blocks: buzzer generates timed continuous and stop instructions', () => {
    const w=useWorkspaceStore()
    const id=w.addBlock('buzzer',{pin:8,mode:'timed',frequency:440,duration:500})!
    const sim=useSimulatorStore()
    sim.execute(w.findBlock(id)!)
    expect(sim.buzzerFrequency).toBe(440)
    expect(generateArduinoCode(w.blocks)).toContain('tone(8, 440, 500);')
    w.updateField(id,'mode','continuous')
    expect(generateArduinoCode(w.blocks)).toContain('tone(8, 440);')
    w.updateField(id,'mode','stop')
    sim.execute(w.findBlock(id)!)
    expect(sim.buzzerFrequency).toBe(0)
    expect(generateArduinoCode(w.blocks)).toContain('noTone(8);')
  })
})
