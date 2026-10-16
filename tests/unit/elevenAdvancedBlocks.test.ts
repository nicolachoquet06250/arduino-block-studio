import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import { builtinType, makeBuiltin } from '@/services/builtins'
import { generateArduinoCode } from '@/services/arduinoCode'

beforeEach(() => setActivePinia(createPinia()))

describe('eleven advanced Arduino block features', () => {
  it('advanced blocks: bitwise expressions have exact Arduino types and simulated arithmetic', () => {
    const w = useWorkspaceStore()
    const a = w.addBlock('variable', { mode: 'init', name: 'mask', dataType: 'unsigned long', value: 0 })!
    expect(w.setBuiltinField(a, 'value', [], makeBuiltin('bitwise_logic', { mode: 'or', left: 5, right: 3 }))).toBe(true)
    expect(useSimulatorStore().readNumber(w.findBlock(a)!.fields.value)).toBe(7)
    expect(w.updateField(a, 'value', makeBuiltin('bitwise_logic', { mode: 'and', left: 5, right: 3 }))).toBe(true)
    expect(useSimulatorStore().readNumber(w.findBlock(a)!.fields.value)).toBe(1)
    expect(w.updateField(a, 'value', makeBuiltin('bit_manipulation', { mode: 'set', value: 1, index: 4 }))).toBe(true)
    expect(useSimulatorStore().readNumber(w.findBlock(a)!.fields.value)).toBe(17)
    expect(builtinType(makeBuiltin('bit_manipulation', { mode: 'read' }))).toBe('bool')
    expect(builtinType(makeBuiltin('bitwise_logic', { mode: 'and' }))).toBe('unsigned long')
    const code = generateArduinoCode(w.blocks)
    expect(code).toContain('1UL <<')
    expect(code).toContain('ab_var_mask')
  })

  it('advanced blocks: switch branches and loop control generate nested valid C++', () => {
    const w = useWorkspaceStore()
    const loop = w.addBlock('for_loop', { start: 0, end: 4, step: 1 })!
    const sw = w.addBlock('switch_control', { value: 2 }, loop)!
    const one = w.addBlock('switch_branch', { mode: 'case', value: 2 }, sw)!
    const fallback = w.addBlock('switch_branch', { mode: 'default' }, sw)!
    expect(w.addBlock('digital_write', { pin: 13, state: 'HIGH' }, one)).toBeTruthy()
    expect(w.addBlock('digital_write', { pin: 13, state: 'LOW' }, fallback)).toBeTruthy()
    expect(w.addBlock('loop_control', { mode: 'continue' }, loop)).toBeTruthy()
    const code = generateArduinoCode(w.blocks)
    expect(code).toContain('switch ((long)(2)) {')
    expect(code).toContain('case 2: {')
    expect(code).toContain('default: {')
    expect(code).toContain('digitalWrite(13, HIGH)')
    expect(code).toContain('continue;')
    expect(code).toContain('for (long')
  })

  it('advanced blocks: nonblocking timers generate rollover-safe millis guards', () => {
    const w = useWorkspaceStore()
    const every = w.addBlock('nonblocking_timer', { mode: 'every', interval: 500 })!
    expect(w.addBlock('digital_write', { pin: 13, state: 'HIGH' }, every)).toBeTruthy()
    const once = w.addBlock('nonblocking_timer', { mode: 'after', interval: 1000 })!
    expect(w.addBlock('digital_write', { pin: 13, state: 'LOW' }, once)).toBeTruthy()
    w.addBlock('nonblocking_timer', { mode: 'reset' })
    const code = generateArduinoCode(w.blocks)
    expect(code).toContain('millis() - ab_timer_')
    expect(code).toContain('_fired = true;')
    expect(code).toContain('_fired = false;')
    expect(code).not.toContain('delay(500);')
    expect(code).toContain('digitalWrite(13, HIGH)')
  })

  it('advanced blocks: hardware blocks generate standalone AVR helpers and control calls', () => {
    const w = useWorkspaceStore()
    w.addBlock('external_interrupt', { mode: 'attach', pin: 2, edge: 'FALLING' })
    w.addBlock('ultrasonic_distance', { trig: 2, echo: 3, mode: 'cm' })
    w.addBlock('spi_bus', { mode: 'begin' })
    w.addBlock('spi_bus', { mode: 'configure', clockMode: 3 })
    w.addBlock('spi_bus', { mode: 'transfer', value: 42 })
    w.addBlock('lcd_i2c', { mode: 'begin', address: 39, columns: 16 })
    w.addBlock('lcd_i2c', { mode: 'print', message: 'HELLO' })
    w.addBlock('dc_motor', { mode: 'forward', in1: 7, in2: 8, pwm: 9, speed: 180 })
    w.addBlock('shift_register', { mode: 'set', dataPin: 8, clockPin: 12, latchPin: 11, index: 3 })
    const code = generateArduinoCode(w.blocks)
    for (const required of ['attachInterrupt(digitalPinToInterrupt(2), ab_irq2, FALLING)',
      'pulseIn(echo, HIGH, timeout)', 'SPCR =', 'SPDR = value', 'ab_spiMode(3);',
      '#include <Wire.h>', 'void ab_lcdBegin(', 'ab_lcdPrint("HELLO");',
      'analogWrite(9, 180)', 'shiftOut(dataPin, clockPin, MSBFIRST, value)']) {
      expect(code).toContain(required)
    }
    expect(code).toContain('#include <avr/interrupt.h>')
    expect(code).not.toContain('EECR |=' )
  })

  it('advanced blocks: interrupts sensors and register operations have deterministic simulation', () => {
    const w = useWorkspaceStore(), sim = useSimulatorStore()
    const irq = w.addBlock('external_interrupt', { mode: 'attach', pin: 2, edge: 'RISING' })!
    sim.execute(w.findBlock(irq)!)
    sim.setDigitalInput(2, true)
    sim.setDigitalInput(2, false)
    sim.setDigitalInput(2, true)
    expect(sim.readNumber(makeBuiltin('external_interrupt', { mode: 'count', pin: 2 }))).toBe(2)
    sim.ultrasonicDistance = 20
    expect(sim.readNumber(makeBuiltin('ultrasonic_distance', { mode: 'mm' }))).toBe(200)
    expect(sim.readNumber(makeBuiltin('bit_manipulation', { mode: 'read', value: 8, index: 3 }))).toBe(1)
    expect(sim.readNumber(makeBuiltin('bit_manipulation', { mode: 'clear', value: 15, index: 2 }))).toBe(11)
    const shift = w.addBlock('shift_register', { mode: 'write', value: 5 })!
    sim.execute(w.findBlock(shift)!)
    expect(sim.shiftValue).toBe(5)
    w.updateField(shift, 'mode', 'set')
    w.updateField(shift, 'index', 3)
    sim.execute(w.findBlock(shift)!)
    expect(sim.shiftValue).toBe(13)
    const motor = w.addBlock('dc_motor', { mode: 'reverse', speed: 100 })!
    sim.execute(w.findBlock(motor)!)
    expect(sim.motorDirection).toBe('reverse')
    expect(sim.motorSpeed).toBe(100)
    const lcd = w.addBlock('lcd_i2c', { mode: 'print', message: 'TEST' })!
    sim.execute(w.findBlock(lcd)!)
    expect(sim.lcdText).toBe('TEST')
    expect(sim.readNumber(makeBuiltin('spi_bus', { mode: 'transfer', value: 42 }))).toBe(255)
    sim.reset()
    expect(sim.irqCounts[2]).toBe(0)
    expect(sim.shiftValue).toBe(0)
  })
  it('advanced blocks: all hardware command modes emit guarded AVR statements', () => {
    const modes = [
      ['external_interrupt','attach','attachInterrupt('], ['external_interrupt','detach','detachInterrupt('],
      ['external_interrupt','count','void ab_irq2'], ['spi_bus','begin','ab_spiBegin();'],
      ['spi_bus','configure','ab_spiMode('], ['spi_bus','transfer','ab_spiTransfer('], ['spi_bus','end','ab_spiEnd();'],
      ['lcd_i2c','begin','ab_lcdBegin('], ['lcd_i2c','print','ab_lcdPrint('], ['lcd_i2c','cursor','ab_lcdCursor('],
      ['lcd_i2c','clear','ab_lcdCommand(0x01)'], ['lcd_i2c','backlight','ab_lcdBacklight('],
      ['dc_motor','forward','digitalWrite('], ['dc_motor','reverse','digitalWrite('],
      ['dc_motor','coast','analogWrite('], ['dc_motor','brake','analogWrite('], ['dc_motor','speed','analogWrite('],
      ['shift_register','write','ab_shiftWrite('], ['shift_register','set','ab_shiftWrite('],
      ['shift_register','clear','ab_shiftWrite('], ['shift_register','reset','ab_shiftWrite('],
      ['nonblocking_timer','every','millis() -'], ['nonblocking_timer','after','_fired = true'],
    ] as const
    for (const [key, mode, expected] of modes) {
      const w = useWorkspaceStore()
      w.clearWorkspace()
      const id = w.addBlock(key, { mode })!
      expect(id, key + '/' + mode).toBeTruthy()
      const code = generateArduinoCode(w.blocks)
      expect(code, key + '/' + mode).toContain(expected)
      if (key !== 'nonblocking_timer') useSimulatorStore().execute(w.findBlock(id)!)
    }
    const w=useWorkspaceStore()
    w.clearWorkspace()
    const every=w.addBlock('nonblocking_timer',{mode:'every',interval:20})!
    w.addBlock('nonblocking_timer',{mode:'reset'})
    expect(generateArduinoCode(w.blocks)).toContain('ab_timer_')
    expect(w.findBlock(every)?.key).toBe('nonblocking_timer')
  })

  it('advanced blocks: all bit manipulation and sensor value modes execute and compile', () => {
    const w = useWorkspaceStore()
    const sim = useSimulatorStore()
    sim.ultrasonicDistance = 20
    const cases = [
      ['bit_manipulation', {mode:'read',value:5,index:0}, 1],
      ['bit_manipulation', {mode:'set',value:5,index:1}, 7],
      ['bit_manipulation', {mode:'clear',value:5,index:0}, 4],
      ['bit_manipulation', {mode:'toggle',value:5,index:1}, 7],
      ['bit_manipulation', {mode:'shl',value:5,index:1}, 10],
      ['bit_manipulation', {mode:'shr',value:5,index:1}, 2],
      ['bitwise_logic', {mode:'or',left:5,right:3}, 7],
      ['bitwise_logic', {mode:'and',left:5,right:3}, 1],
      ['ultrasonic_distance', {mode:'cm',trig:2,echo:3}, 20],
      ['ultrasonic_distance', {mode:'mm',trig:2,echo:3}, 200],
      ['ultrasonic_distance', {mode:'inches',trig:2,echo:3}, 8],
      ['spi_bus', {mode:'transfer',value:33}, 255],
      ['external_interrupt', {mode:'count',pin:2}, 0],
    ] as const
    for (const [key,args,expected] of cases) {
      w.clearWorkspace()
      const b = makeBuiltin(key, { ...args })
      const id = w.addBlock('variable',{mode:'init',name:'out',dataType:builtinType(b),value:0})!
      expect(w.updateField(id,'value',b),key+JSON.stringify(args)).toBe(true)
      expect(sim.readNumber(w.findBlock(id)!.fields.value),key+JSON.stringify(args)).toBe(expected)
      const cpp = generateArduinoCode(w.blocks)
      expect(cpp).toContain('ab_var_out =')
      if (key === 'ultrasonic_distance') expect(cpp).toContain('pulseIn(echo, HIGH, timeout)')
      if (key === 'bitwise_logic') expect(cpp).toContain('(unsigned long)')
      if (key === 'external_interrupt') expect(cpp).toContain('ab_irqRead')
    }
  })

  it('advanced blocks: simulation covers interrupt edges motor stops and LCD resets', () => {
    const w=useWorkspaceStore(),sim=useSimulatorStore()
    const irq=w.addBlock('external_interrupt',{mode:'attach',pin:3,edge:'CHANGE'})!
    sim.execute(w.findBlock(irq)!)
    sim.setDigitalInput(3,true)
    sim.setDigitalInput(3,false)
    expect(sim.irqCounts[3]).toBe(2)
    w.updateField(irq,'edge','FALLING')
    sim.execute(w.findBlock(irq)!)
    sim.setDigitalInput(3,true)
    sim.setDigitalInput(3,false)
    expect(sim.irqCounts[3]).toBe(3)
    w.updateField(irq,'edge','LOW')
    sim.execute(w.findBlock(irq)!)
    sim.setDigitalInput(3,true)
    sim.setDigitalInput(3,false)
    expect(sim.irqCounts[3]).toBe(4)
    w.updateField(irq,'mode','detach')
    sim.execute(w.findBlock(irq)!)
    sim.setDigitalInput(3,true)
    expect(sim.irqCounts[3]).toBe(4)
    const motor=w.addBlock('dc_motor',{mode:'forward',speed:160})!
    for(const [mode,speed] of [['forward',160],['reverse',160],['speed',160],['brake',0],['coast',0]] as const){
      w.updateField(motor,'mode',mode)
      sim.execute(w.findBlock(motor)!)
      expect(sim.motorSpeed).toBe(speed)
    }
    const lcd=w.addBlock('lcd_i2c',{mode:'print',message:'HELLO'})!
    sim.execute(w.findBlock(lcd)!)
    expect(sim.lcdText).toBe('HELLO')
    w.updateField(lcd,'mode','backlight')
    w.updateField(lcd,'state','off')
    sim.execute(w.findBlock(lcd)!)
    expect(sim.lcdBacklight).toBe(false)
    w.updateField(lcd,'mode','clear')
    sim.execute(w.findBlock(lcd)!)
    expect(sim.lcdText).toBe('')
    const shift=w.addBlock('shift_register',{mode:'write',value:7,index:1})!
    sim.execute(w.findBlock(shift)!)
    for(const [mode,expected] of [['clear',5],['set',7],['reset',0]] as const){
      w.updateField(shift,'mode',mode)
      sim.execute(w.findBlock(shift)!)
      expect(sim.shiftValue).toBe(expected)
    }
  })

})
