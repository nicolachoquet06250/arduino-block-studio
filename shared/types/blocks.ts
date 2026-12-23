export type BlockKey = 'setup' | 'loop' | 'if' | 'else_if' | 'else' | 'variable' | 'constant' | 'pin_mode' | 'digital_write' | 'analog_write' | 'delay' | 'serial_begin' | 'serial_print' | 'servo_write' | 'matrix_draw' | 'matrix_custom' | 'op_add' | 'op_subtract' | 'op_multiply' | 'op_divide' | 'op_modulo' | 'function_def' | 'function_call' | 'function_return' | 'param' | 'analog_read' | 'digital_read' | 'for_loop' | 'while_loop' | 'op_compare' | 'op_logic' | 'op_map' | 'time_millis' | 'serial_read' | 'buzzer' | 'random_number' | 'math_function' | 'constrain_value' | 'array_data' | 'time_micros' | 'pulse_measure' | 'serial_available' | 'button_debounce' | 'eeprom_memory' | 'i2c_bus' | 'switch_control' | 'switch_branch' | 'loop_control' | 'nonblocking_timer' | 'external_interrupt' | 'ultrasonic_distance' | 'bit_manipulation' | 'spi_bus' | 'lcd_i2c' | 'dc_motor' | 'shift_register' | 'bitwise_logic' | 'type_converter' | 'analog_joystick' | 'rotary_encoder' | 'stepper_motor' | 'neopixel_strip' | 'state_machine' | 'state_branch' | 'state_transition' | 'lcd_value' | 'lcd_format' | 'lcd_glyph' | 'lcd_progress' | 'lcd_menu' | 'lcd_page' | 'lcd_scroll' | 'lcd_cursor' | 'lcd_region' | 'lcd_indicator'
export type BlockCategory = 'program' | 'conditions' | 'loops' | 'functions' | 'state_machines' | 'variables' | 'math' | 'logic' | 'bits' | 'timing' | 'pins' | 'inputs' | 'sensors' | 'actuators' | 'led' | 'lcd_text' | 'lcd_widgets' | 'lcd_custom' | 'serial' | 'buses'
export type Category = 'favorites' | BlockCategory
export type CategoryFamily = 'programming' | 'data' | 'hardware' | 'display' | 'communication'
/** A variable/constant dropped on an expression field always becomes a locked usage. */
export interface FieldReference { kind: 'reference'; symbol: 'variable' | 'constant'; mode: 'use'; name: string }
export type OperationSymbol = '+' | '-' | '*' | '/' | '%'
export type OperationKey = 'op_add' | 'op_subtract' | 'op_multiply' | 'op_divide' | 'op_modulo'
export type ExpressionSide = 'left' | 'right' | `arg_${string}` | `builtin_${string}`
export interface FieldParameterReference { kind: 'parameter'; functionId: string; parameterId: string }
export interface FieldFunctionCall { kind: 'function'; functionId: string; args: Record<string, FieldValue> }
export interface FieldOperation { kind: 'operation'; operator: OperationSymbol; left: FieldValue; right: FieldValue }
export type BuiltinKey = 'analog_read' | 'digital_read' | 'op_compare' | 'op_logic' | 'op_map' | 'time_millis' | 'serial_read' | 'for_counter' | 'random_number' | 'math_function' | 'constrain_value' | 'array_data' | 'time_micros' | 'pulse_measure' | 'serial_available' | 'button_debounce' | 'eeprom_memory' | 'i2c_bus' | 'external_interrupt' | 'ultrasonic_distance' | 'bit_manipulation' | 'spi_bus' | 'bitwise_logic' | 'type_converter' | 'analog_joystick' | 'rotary_encoder' | 'stepper_motor' | 'state_transition' | 'lcd_menu' | 'lcd_page'
export interface FieldBuiltin { kind: 'builtin'; key: BuiltinKey; args: Record<string, FieldValue> }
export type FieldValue = string | number | number[] | FieldReference | FieldOperation | FieldParameterReference | FieldFunctionCall | FieldBuiltin
export const parameterTypes = ['bool', 'byte', 'char', 'short', 'unsigned short', 'int', 'unsigned int', 'long', 'unsigned long', 'float', 'double'] as const
export type ParameterDataType = typeof parameterTypes[number]
export type FunctionReturnType = ParameterDataType
export interface FunctionParameter { id: string; name: string; dataType: ParameterDataType }
export type BlockFields = Record<string, FieldValue>
export interface Block { id: string; disabled?: boolean; key: BlockKey; parentId: string | null; fields: BlockFields; children: Block[] }
export interface FieldDefinition { name: string; type: 'select' | 'text' | 'number' | 'matrix_grid'; options?: readonly (string | number)[]; default?: FieldValue; min?: number; max?: number; unit?: string }
export type BlockColor = 'setup' | 'loop' | 'logic' | 'variable' | 'constant' | 'operation' | 'io' | 'delay' | 'serial' | 'servo' | 'matrix'
export interface BlockDefinition { category: BlockCategory; title: string; color: BlockColor; type?: 'container'; fields?: FieldDefinition[] }
export type ExampleKey = 'blink' | 'potentiometer' | 'matrix' | 'buzzer' | 'serial' | 'lcd_hello_world'
export type DragPayload = { action: 'add'; key: BlockKey } | { action: 'move'; id: string }
export function isFieldReference(value: FieldValue | undefined): value is FieldReference {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && value.kind === 'reference'
}

export function isFieldOperation(value: FieldValue | undefined): value is FieldOperation {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && value.kind === 'operation'
}

export function isFieldParameterReference(value: FieldValue | undefined): value is FieldParameterReference {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && value.kind === 'parameter'
}

export function isFieldFunctionCall(value: FieldValue | undefined): value is FieldFunctionCall {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && value.kind === 'function'
}

export function isFieldBuiltin(value: FieldValue | undefined): value is FieldBuiltin {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && value.kind === 'builtin'
}
