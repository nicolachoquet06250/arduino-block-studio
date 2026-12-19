import { blockDefinitions } from '#shared/data/blocks'
import type { BlockFields, BlockKey, BuiltinKey, FieldBuiltin, FieldValue, ParameterDataType } from '#shared/types/blocks'

export const valueBlockKeys = [
  'analog_read', 'digital_read', 'op_compare', 'op_logic', 'op_map', 'time_millis', 'serial_read',
  'random_number', 'math_function', 'constrain_value', 'array_data', 'time_micros', 'pulse_measure', 'serial_available', 'button_debounce', 'eeprom_memory', 'i2c_bus', 'external_interrupt', 'ultrasonic_distance', 'bit_manipulation', 'spi_bus', 'bitwise_logic', 'type_converter', 'analog_joystick', 'rotary_encoder', 'stepper_motor', 'state_transition', 'lcd_menu', 'lcd_page',
] as const

export function isValueBlockKey(key: string): key is (typeof valueBlockKeys)[number] {
  return (valueBlockKeys as readonly string[]).includes(key)
}

export function builtinType(value: FieldBuiltin): ParameterDataType {
  switch (value.key) {
    case 'analog_read': return 'int'
    case 'digital_read': case 'op_compare': case 'op_logic': return 'bool'
    case 'op_map': return value.args.mode === 'float' ? 'float' : value.args.mode === 'double' ? 'double' : 'long'
    case 'time_millis': return 'unsigned long'
    case 'serial_read': return value.args.mode === 'read' ? 'int' : 'bool'
    case 'random_number': return 'long'
    case 'math_function': return 'float'
    case 'constrain_value': return value.args.mode === 'float' ? 'float' : 'long'
    case 'array_data': return 'int'
    case 'time_micros': case 'pulse_measure': return 'unsigned long'
    case 'serial_available': return value.args.mode === 'boolean' ? 'bool' : 'int'
    case 'button_debounce': return 'bool'
    case 'eeprom_memory': case 'i2c_bus': return 'int'
    case 'external_interrupt': return 'unsigned long'
    case 'ultrasonic_distance': return 'long'
    case 'bit_manipulation': return value.args.mode === 'read' ? 'bool' : 'unsigned long'
    case 'spi_bus': return 'byte'
    case 'bitwise_logic': return 'unsigned long'
    case 'type_converter': return ['int','long','float','double','bool','char','byte'].includes(String(value.args.mode)) ? value.args.mode as ParameterDataType : 'int'
    case 'analog_joystick': return value.args.mode === 'button' ? 'bool' : value.args.mode === 'angle' ? 'float' : 'int'
    case 'rotary_encoder': return 'long'
    case 'stepper_motor': return 'bool'
    case 'state_transition': return 'long'
    case 'lcd_menu': case 'lcd_page': return 'int'
    case 'for_counter': return 'long'
  }
}

export function makeBuiltin(key: BuiltinKey, initial: BlockFields = {}): FieldBuiltin {
  if (key === 'for_counter') return { kind: 'builtin', key, args: { loopId: String(initial.loopId ?? '') } }
  const args: Record<string, FieldValue> = {}
  for (const field of blockDefinitions[key as BlockKey].fields ?? []) {
    const raw = initial[field.name] ?? field.default ?? field.options?.[0] ?? 0
    args[field.name] = Array.isArray(raw) ? [...raw] : raw
  }
  if (key === 'array_data') args.mode = 'get'
  if (key === 'eeprom_memory' || key === 'i2c_bus') args.mode = 'read'
  if (key === 'bit_manipulation') args.mode = initial.mode ?? 'read'
  if (key === 'external_interrupt') args.mode = 'count'
  if (key === 'spi_bus') args.mode = 'transfer'
  if (key === 'rotary_encoder') args.mode = 'position'
  if (key === 'stepper_motor') args.mode = 'busy'
  if (key === 'state_transition') args.mode = 'current'
  if (key === 'lcd_menu') args.mode = 'selected'
  if (key === 'lcd_page') args.mode = 'current'
  return { kind: 'builtin', key, args }
}

export function isBuiltinOption(key: BuiltinKey, name: string): boolean {
  return name === 'mode' || name === 'operator' || name === 'pin' || name === 'activeLevel' || name === 'name' || (key === 'for_counter' && name === 'loopId')
}

export function builtinNumericFields(value: FieldBuiltin): string[] {
  if (value.key === 'for_counter') return []
  return (blockDefinitions[value.key].fields ?? []).filter(f => f.type === 'number').map(f => f.name)
}
