import { describe, expect, it } from 'vitest'
import { blockDefinitions } from '@/data/blocks'
import { makeBuiltin, builtinType } from '@/services/builtins'
import { generateArduinoCode } from '@/services/arduinoCode'
import type { Block, BlockKey, FieldValue } from '@/types/blocks'

const block = (key: BlockKey, fields: Record<string, FieldValue>, id = key): Block =>
  ({ id, key, fields, children: [], parentId: null })

describe('new Arduino blocks', () => {
  it('NB-01: ten new blocks expose correct modes and produce expected Arduino C++', () => {
    const keys: BlockKey[] = [
      'random_number','math_function','constrain_value','array','time_micros',
      'pulse_in','serial_available','button_debounce','eeprom','i2c',
    ]
    for (const key of keys) expect(blockDefinitions[key]?.title, key).toBeTruthy()
    const code = generateArduinoCode([
      block('array', {mode:'init',name:'values',size:8,index:0,value:0}),
      block('array', {mode:'write',name:'values',size:8,index:2,value:42}, 'array-write'),
      block('eeprom', {mode:'write',address:3,value:6}),
      block('eeprom', {mode:'update',address:4,value:9}, 'eeprom-update'),
      block('i2c', {mode:'write',address:72,value:10,count:1}),
      block('i2c', {mode:'request',address:72,value:0,count:2}, 'i2c-request'),
      block('i2c', {mode:'init',address:72,value:0,count:1}, 'i2c-init'),
      block('variable', {mode:'init',name:'rnd',dataType:'long',
        value:makeBuiltin('random_number',{mode:'range',minimum:10,maximum:100})}),
      block('variable', {mode:'init',name:'math',dataType:'float',
        value:makeBuiltin('math_function',{mode:'sqrt',value:81,operand:2})}),
      block('variable', {mode:'init',name:'constrained',dataType:'float',
        value:makeBuiltin('constrain_value',{value:200,minimum:0,maximum:180})}),
      block('variable', {mode:'init',name:'fromArray',dataType:'long',
        value:makeBuiltin('array',{mode:'read',name:'values',size:8,index:2,value:0})}),
      block('variable', {mode:'init',name:'elapsed',dataType:'unsigned long',
        value:makeBuiltin('time_micros',{mode:'elapsed',from:12})}),
      block('variable', {mode:'init',name:'impulse',dataType:'unsigned long',
        value:makeBuiltin('pulse_in',{pin:2,mode:'HIGH',timeout:1000000})}),
      block('variable', {mode:'init',name:'available',dataType:'int',
        value:makeBuiltin('serial_available')}),
      block('variable', {mode:'init',name:'button',dataType:'bool',
        value:makeBuiltin('button_debounce',{pin:2,mode:'just_pressed',debounce:30})}),
      block('variable', {mode:'init',name:'saved',dataType:'int',
        value:makeBuiltin('eeprom',{mode:'read',address:0,value:0})}),
      block('variable', {mode:'init',name:'byte',dataType:'int',
        value:makeBuiltin('i2c',{mode:'read',address:72,value:0,count:1})}),
    ])
    for (const expected of [
      'long ab_array_values[8]', 'ab_array_values[constrain(', '#include <EEPROM.h>',
      'EEPROM.write(', 'EEPROM.update(', '#include <Wire.h>', 'Wire.beginTransmission(',
      'Wire.requestFrom(', 'Wire.begin();', 'random((long)(10), (long)(100))',
      'sqrtf(', 'constrain((float)', 'micros()', 'pulseIn(', 'Serial.available()',
      'ab_buttonDebounce(', 'EEPROM.read(', 'Wire.read()',
    ]) expect(code, expected).toContain(expected)
    expect(code).not.toContain('undefined')
    expect(builtinType(makeBuiltin('button_debounce'))).toBe('bool')
    expect(builtinType(makeBuiltin('time_micros'))).toBe('unsigned long')
  })
})
