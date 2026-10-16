import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import { makeBuiltin, builtinType } from '@/services/builtins'
import { applyReferenceDrop } from '@/services/fieldReferences'
import { generateArduinoCode } from '@/services/arduinoCode'

beforeEach(() => setActivePinia(createPinia()))

describe('new Arduino blocks', () => {
  it('new blocks: random math and constraints produce typed composable C++ expressions', () => {
    const w = useWorkspaceStore()
    const random = w.addBlock('variable', { mode:'init',name:'randomVal',dataType:'long',value:0 })!
    expect(applyReferenceDrop(w,{action:'add',key:'random_number'},random,'value')).toBe(true)
    expect(w.updateField(random,'value',makeBuiltin('random_number',{mode:'range',min:10,max:100}))).toBe(true)
    const fraction = w.addBlock('variable',{mode:'init',name:'fraction',dataType:'float',value:0})!
    expect(w.setBuiltinField(fraction,'value',[],makeBuiltin('math_function',{mode:'pow',value:2,other:3}))).toBe(true)
    const bounded = w.addBlock('variable',{mode:'init',name:'bounded',dataType:'long',value:0})!
    expect(w.setBuiltinField(bounded,'value',[],makeBuiltin('constrain_value',{mode:'long',value:270,min:0,max:180}))).toBe(true)
    const sim = useSimulatorStore()
    expect(sim.readNumber(w.findBlock(fraction)!.fields.value)).toBe(8)
    expect(sim.readNumber(w.findBlock(bounded)!.fields.value)).toBe(180)
    expect(builtinType(makeBuiltin('random_number'))).toBe('long')
    expect(builtinType(makeBuiltin('math_function'))).toBe('float')
    const sketch = generateArduinoCode(w.blocks)
    expect(sketch).toContain('random((long)(10), (long)(100))')
    expect(sketch).toContain('powf((float)(2), (float)(3))')
    expect(sketch).toContain('constrain((long)(270), (long)(0), (long)(180))')
    expect(sketch).toContain('#include <math.h>')
  })

  it('new blocks: declared arrays support bounded reads and writes in code and simulation', () => {
    const w = useWorkspaceStore()
    const declare = w.addBlock('array_data',{mode:'declare',name:'temperatures',size:3})!
    const assign = w.addBlock('array_data',{mode:'set',name:'temperatures',index:2,value:123})!
    const receiver = w.addBlock('variable',{mode:'init',name:'sensor',dataType:'int',value:0})!
    expect(w.setBuiltinField(receiver,'value',[],makeBuiltin('array_data',{name:'temperatures',index:20}))).toBe(true)
    const sim = useSimulatorStore()
    sim.execute(w.findBlock(declare)!)
    sim.execute(w.findBlock(assign)!)
    expect(sim.readNumber(w.findBlock(receiver)!.fields.value)).toBe(123)
    const sketch = generateArduinoCode(w.blocks)
    expect(sketch).toContain('int ab_array_temperatures[3] = {};')
    expect(sketch).toContain('ab_array_temperatures[constrain((long)(2), 0L, 2L)] = (int)(123)')
    expect(sketch).toContain('ab_array_temperatures[constrain((long)(20), 0L, 2L)]')
    expect(sketch.match(/int ab_array_temperatures\[3\]/g)).toHaveLength(1)
  })

  it('new blocks: microseconds pulse measurements and serial counts respect Arduino types', () => {
    const w = useWorkspaceStore()
    const micros = w.addBlock('variable',{mode:'init',name:'microTime',dataType:'unsigned long',value:0})!
    const pulse = w.addBlock('variable',{mode:'init',name:'duration',dataType:'unsigned long',value:0})!
    const count = w.addBlock('variable',{mode:'init',name:'serialBytes',dataType:'int',value:0})!
    const available = w.addBlock('variable',{mode:'init',name:'hasSerial',dataType:'bool',value:0})!
    expect(w.setBuiltinField(micros,'value',[],makeBuiltin('time_micros',{mode:'elapsed',from:0}))).toBe(true)
    expect(w.setBuiltinField(pulse,'value',[],makeBuiltin('pulse_measure',{mode:'LOW',pin:3,timeout:1500}))).toBe(true)
    expect(w.setBuiltinField(count,'value',[],makeBuiltin('serial_available',{mode:'count'}))).toBe(true)
    expect(w.setBuiltinField(available,'value',[],makeBuiltin('serial_available',{mode:'boolean'}))).toBe(true)
    const sim = useSimulatorStore()
    sim.serialInput='ABC'
    sim.sendSerial()
    expect(sim.readNumber(w.findBlock(count)!.fields.value)).toBe(3)
    expect(sim.readNumber(w.findBlock(available)!.fields.value)).toBe(1)
    expect(sim.readNumber(w.findBlock(pulse)!.fields.value)).toBe(0)
    const sketch = generateArduinoCode(w.blocks)
    expect(sketch).toContain('micros() - (unsigned long)(0)')
    expect(sketch).toContain('pulseIn(3, LOW, (unsigned long)(1500))')
    expect(sketch).toContain('Serial.available() > 0')
  })

  it('new blocks: debounce EEPROM and I2C generate helpers and maintain simulated state', () => {
    const w = useWorkspaceStore()
    const state = w.addBlock('variable',{mode:'init',name:'button',dataType:'bool',value:0})!
    expect(w.setBuiltinField(state,'value',[],makeBuiltin('button_debounce',{mode:'state',pin:2,activeLevel:'HIGH',interval:25}))).toBe(true)
    const write = w.addBlock('eeprom_memory',{mode:'update',address:21,value:85})!
    const read = w.addBlock('variable',{mode:'init',name:'saved',dataType:'int',value:0})!
    expect(w.setBuiltinField(read,'value',[],makeBuiltin('eeprom_memory',{address:21}))).toBe(true)
    const bus = w.addBlock('i2c_bus',{mode:'write',address:72,value:10})!
    const rx = w.addBlock('variable',{mode:'init',name:'sensor',dataType:'int',value:0})!
    expect(w.setBuiltinField(rx,'value',[],makeBuiltin('i2c_bus',{address:72}))).toBe(true)
    const sim=useSimulatorStore()
    sim.setDigitalInput(2,false)
    expect(sim.readNumber(w.findBlock(state)!.fields.value)).toBe(0)
    sim.execute(w.findBlock(write)!)
    expect(sim.readNumber(w.findBlock(read)!.fields.value)).toBe(85)
    expect(w.updateField(write,'mode','write')).toBe(true)
    expect(w.updateField(write,'value',200)).toBe(true)
    sim.execute(w.findBlock(write)!)
    expect(sim.readNumber(w.findBlock(read)!.fields.value)).toBe(200)
    expect(generateArduinoCode(w.blocks)).toContain('EEPROM.write(constrain((int)(21), 0, 1023), (uint8_t)(200));')
    expect(w.updateField(write,'mode','update')).toBe(true)
    expect(w.updateField(write,'value',85)).toBe(true)
    sim.execute(w.findBlock(write)!)
    expect(sim.readNumber(w.findBlock(read)!.fields.value)).toBe(85)
    sim.reset()
    expect(sim.readNumber(w.findBlock(read)!.fields.value)).toBe(85)
    sim.execute(w.findBlock(bus)!)
    expect(sim.readNumber(w.findBlock(rx)!.fields.value)).toBe(10)
    const sketch = generateArduinoCode(w.blocks)
    expect(sketch).toContain('#include <avr/io.h>')
    expect(sketch).toContain('#include <avr/interrupt.h>')
    expect(sketch).toContain('EECR |= _BV(EERE);')
    expect(sketch).toContain('EECR |= _BV(EEMPE);')
    expect(sketch).toContain('EECR |= _BV(EEPE);')
    expect(sketch).toContain('SREG = savedSreg;')
    expect(sketch).toContain('if (read(address) != value) write(address, value);')
    expect(sketch).toContain('EEPROM.update(constrain((int)(21), 0, 1023), (uint8_t)(85));')
    expect(sketch).toContain('#include <Wire.h>')
    expect(sketch).toContain('Wire.begin();')
    expect(sketch).toContain('Wire.beginTransmission((uint8_t)(constrain((int)(72), 1, 127)));')
    expect(sketch).toContain('Wire.requestFrom(address, (uint8_t)1);')
    expect(sketch).toContain('bool ab_debounce(')
    expect(sketch).toContain('ab_debounce(2, true, (unsigned long)(25), 0)')
    expect(sketch.match(/bool ab_debounce\(/g)).toHaveLength(1)
  })
})
