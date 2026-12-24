import type { FieldValue, ParameterDataType } from '#shared/types/blocks'

/** Scalars remain numeric in Pinia and in the Arduino simulator, including bool and char. */
export interface ValueEditor {
  kind: 'checkbox' | 'number' | 'character'
  step?: 1 | 'any'
  min?: number
  max?: number
  inputMode?: 'numeric' | 'decimal' | 'text'
}

const avrBounds: Partial<Record<ParameterDataType, readonly [number, number]>> = {
  byte: [0, 255],
  char: [-128, 127],
  short: [-32768, 32767],
  'unsigned short': [0, 65535],
  int: [-32768, 32767],
  'unsigned int': [0, 65535],
  long: [-2147483648, 2147483647],
  'unsigned long': [0, 4294967295],
}

/** Arduino Uno / AVR reference bounds; future board profiles may override these. */
export function editorForType(type: ParameterDataType | null, fieldMin?: number, fieldMax?: number): ValueEditor {
  if (type === 'bool') return { kind: 'checkbox' }
  if (type === 'char') return { kind: 'character', inputMode: 'text' }
  const bounds = type ? avrBounds[type] : undefined
  const min = Math.max(fieldMin ?? -Infinity, bounds?.[0] ?? -Infinity)
  const max = Math.min(fieldMax ?? Infinity, bounds?.[1] ?? Infinity)
  return {
    kind: 'number',
    step: type === 'float' || type === 'double' ? 'any' : 1,
    inputMode: type === 'float' || type === 'double' ? 'decimal' : 'numeric',
    ...(Number.isFinite(min) ? { min } : {}),
    ...(Number.isFinite(max) ? { max } : {}),
  }
}

/** Empty/incomplete/invalid entry does not corrupt the last stored value. */
export function parseEditorNumber(raw: string, editor: ValueEditor): number | null {
  if (editor.kind !== 'number') return null
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return null
  if (editor.step === 1 && !Number.isInteger(parsed)) return null
  return Math.min(editor.max ?? Infinity, Math.max(editor.min ?? -Infinity, parsed))
}

/** Character values are stored as numeric ASCII codes for existing C++ / simulator compatibility. */
export function characterFromValue(value: FieldValue | undefined): string {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 32 || value > 126) return ''
  return String.fromCharCode(value)
}
export function characterToValue(raw: string): number | null {
  if (raw === '') return 0
  if (raw.length !== 1) return null
  const code = raw.charCodeAt(0)
  return code >= 32 && code <= 126 ? code : null
}
