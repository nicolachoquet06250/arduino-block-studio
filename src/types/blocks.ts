export type BlockKey = 'setup' | 'loop' | 'pin_mode' | 'digital_write' | 'analog_write' | 'delay' | 'serial_begin' | 'serial_print' | 'servo_write' | 'matrix_draw' | 'matrix_custom'
export type Category = 'all' | 'structure' | 'io' | 'display' | 'control' | 'serial'
export type FieldValue = string | number | number[]
export type BlockFields = Record<string, FieldValue>
export interface Block { id: string; key: BlockKey; parentId: string | null; fields: BlockFields; children: Block[] }
export interface FieldDefinition { name: string; type: 'select' | 'text' | 'number' | 'matrix_grid'; options?: readonly (string | number)[]; default?: FieldValue; min?: number; max?: number }
export type BlockColor = 'setup' | 'loop' | 'io' | 'delay' | 'serial' | 'servo' | 'matrix'
export interface BlockDefinition { category: Exclude<Category, 'all'>; title: string; color: BlockColor; type?: 'container'; fields?: FieldDefinition[] }
export type ExampleKey = 'blink' | 'potentiometer' | 'matrix' | 'buzzer' | 'serial'
export type DragPayload = { action: 'add'; key: BlockKey } | { action: 'move'; id: string }
