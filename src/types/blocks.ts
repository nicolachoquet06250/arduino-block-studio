export type BlockKey = 'setup' | 'loop' | 'if' | 'else_if' | 'else' | 'variable' | 'constant' | 'pin_mode' | 'digital_write' | 'analog_write' | 'delay' | 'serial_begin' | 'serial_print' | 'servo_write' | 'matrix_draw' | 'matrix_custom'
export type Category = 'all' | 'structure' | 'io' | 'display' | 'control' | 'serial'
/** A variable/constant dropped on an expression field always becomes a locked usage. */
export interface FieldReference { kind: 'reference'; symbol: 'variable' | 'constant'; mode: 'use'; name: string }
export type FieldValue = string | number | number[] | FieldReference
export type BlockFields = Record<string, FieldValue>
export interface Block { id: string; key: BlockKey; parentId: string | null; fields: BlockFields; children: Block[] }
export interface FieldDefinition { name: string; type: 'select' | 'text' | 'number' | 'matrix_grid'; options?: readonly (string | number)[]; default?: FieldValue; min?: number; max?: number }
export type BlockColor = 'setup' | 'loop' | 'logic' | 'variable' | 'constant' | 'io' | 'delay' | 'serial' | 'servo' | 'matrix'
export interface BlockDefinition { category: Exclude<Category, 'all'>; title: string; color: BlockColor; type?: 'container'; fields?: FieldDefinition[] }
export type ExampleKey = 'blink' | 'potentiometer' | 'matrix' | 'buzzer' | 'serial'
export type DragPayload = { action: 'add'; key: BlockKey } | { action: 'move'; id: string }
export function isFieldReference(value: FieldValue | undefined): value is FieldReference {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && value.kind === 'reference'
}
