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
})
