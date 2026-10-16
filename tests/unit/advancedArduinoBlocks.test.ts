import { describe, expect, it, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { blockDefinitions } from '@/data/blocks'
import { makeBuiltin, builtinType, isValueBlockKey } from '@/services/builtins'
import { generateArduinoCode } from '@/services/arduinoCode'
import { useSimulatorStore } from '@/stores/simulator'
import type { Block, BlockKey, BlockFields } from '@/types/blocks'

function make(key: BlockKey, fields: BlockFields = {}): Block {
  const defaults: BlockFields = {}
  for (const field of blockDefinitions[key].fields ?? []) {
    defaults[field.name] = field.default ?? field.options?.[0] ?? 0
  }
  return { id: 'new_' + key, key, parentId: null, fields: {...defaults, ...fields}, children: [] }
}
beforeEach(() => setActivePinia(createPinia()))

describe('additional Arduino blocks', () => {
  it('ADV-B01: all ten blocks expose expected usage modes', () => {
    const modes: Record<string, string[]> = {
      random_number: ['maximum','interval'],
      math_function: ['abs','min','max','sqrt','pow','round'],
      constrain_value: [],
      array: ['declare','read','write'],
      time_micros: ['now','elapsed'],
      pulse_in: [],
      serial_available: [],
      button_debounce: ['pressed','just_pressed','just_released'],
      eeprom: ['read','write','update'],
      i2c: ['init','write','request','read'],
    }
    for (const [key, expected] of Object.entries(modes)) {
      expect(blockDefinitions[key as BlockKey].fields?.find(f => f.name === 'mode')?.options ?? []).toEqual(expected)
      expect(isValueBlockKey(key)).toBe(true)
    }
    expect(builtinType(makeBuiltin('random_number'))).toBe('long')
    expect(builtinType(makeBuiltin('eeprom'))).toBe('byte')
    expect(makeBuiltin('i2c').args.mode).toBe('read')
  })

  it('ADV-B02: all new statement modes and nested expression values generate Arduino C++', () => {
    const blocks: Block[] = [
      make('array', {mode:'declare', name:'values', size:4, value:2}),
      make('array', {mode:'write', name:'values', index:1, value:7}),
      make('eeprom', {mode:'write', address:12, value:6}),
      make('eeprom', {mode:'update', address:12, value:7}),
      make('i2c', {mode:'init'}), make('i2c', {mode:'write'}),
      make('i2c', {mode:'request'}),
      make('variable', {mode:'init', name:'v', dataType:'long',
        value:makeBuiltin('random_number', {mode:'interval', min:3, max:9})}),
      make('variable', {mode:'init', name:'b', dataType:'bool',
        value:makeBuiltin('button_debounce', {mode:'pressed'})}),
      make('variable', {mode:'init', name:'s', dataType:'byte', value:makeBuiltin('eeprom')}),
      make('variable', {mode:'init', name:'a', dataType:'int', value:makeBuiltin('array', {name:'values'})}),
      make('variable', {mode:'init', name:'c', dataType:'int', value:makeBuiltin('serial_available')}),
      make('variable', {mode:'init', name:'i', dataType:'int', value:makeBuiltin('i2c')}),
      make('variable', {mode:'init', name:'t', dataType:'unsigned long',
        value:makeBuiltin('time_micros', {mode:'elapsed', from:20})}),
      make('variable', {mode:'init', name:'p', dataType:'unsigned long', value:makeBuiltin('pulse_in')}),
    ]
    const code = generateArduinoCode(blocks)
    for (const snippet of [
      'int ab_array_values[4] = {};', 'ab_read_values(', 'random((long)(3), (long)(9))',
      'ab_buttonRead(', 'Serial.available()', 'micros() - (unsigned long)(20)',
      'pulseIn(', '#include <EEPROM.h>', 'EEPROM.write(', 'EEPROM.update(',
      '#include <Wire.h>', 'Wire.beginTransmission(', 'Wire.requestFrom(', 'Wire.read()',
    ]) expect(code, snippet).toContain(snippet)
    for (const mode of ['abs','min','max','sqrt','pow','round']) {
      const expr = generateArduinoCode([make('variable', {mode:'init', name:'x', dataType:'float',
        value:makeBuiltin('math_function', {mode})})])
      expect(expr).toContain('ab_var_x = ')
    }
    expect(generateArduinoCode([make('variable', {mode:'init', name:'x', dataType:'float',
      value:makeBuiltin('constrain_value')})])).toContain('constrain((float)')
  })

  it('ADV-B03: simulates arrays, EEPROM persistence, I2C, random values and serial bytes', () => {
    const sim = useSimulatorStore()
    sim.execute(make('array', {mode:'declare', name:'values', size:3, value:5}))
    sim.execute(make('array', {mode:'write', name:'values', index:1, value:23}))
    expect(sim.readBuiltin(makeBuiltin('array', {name:'values', index:1}))).toBe(23)
    expect(sim.readBuiltin(makeBuiltin('array', {name:'values', index:99}))).toBe(0)
    sim.execute(make('eeprom', {mode:'write', address:4, value:42}))
    sim.reset()
    expect(sim.readBuiltin(makeBuiltin('eeprom', {address:4}))).toBe(42)
    sim.execute(make('i2c', {mode:'write', address:72, value:13}))
    sim.execute(make('i2c', {mode:'request', address:72, quantity:1}))
    expect(sim.readBuiltin(makeBuiltin('i2c'))).toBe(13)
    expect(sim.readBuiltin(makeBuiltin('i2c'))).toBe(-1)
    sim.serialInput = 'AB'
    sim.sendSerial()
    expect(sim.readBuiltin(makeBuiltin('serial_available'))).toBe(2)
    const n = sim.readBuiltin(makeBuiltin('random_number', {mode:'interval', min:5, max:9}))
    expect(n).toBeGreaterThanOrEqual(5)
    expect(n).toBeLessThan(9)
    expect(sim.readBuiltin(makeBuiltin('pulse_in'))).toBe(0)
  })
})
