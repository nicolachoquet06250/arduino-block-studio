import { parameterTypes } from '@/types/blocks'
import type { FieldValue, ParameterDataType } from '@/types/blocks'

/** Exact Arduino type identity: no silent int/float/bool or signed/unsigned coercion. */
export function normalizeValueType(value: FieldValue | undefined, fallback: ParameterDataType = 'int'): ParameterDataType {
  return parameterTypes.includes(value as ParameterDataType) ? value as ParameterDataType : fallback
}

export function isArithmeticType(type: ParameterDataType): boolean {
  return type !== 'bool'
}

/** Number input literals have no declared block type; they are contextual to the destination. */
export function acceptsLiteralForType(value: FieldValue, type: ParameterDataType): boolean {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false
  if (type === 'bool') return value === 0 || value === 1
  if (type === 'float' || type === 'double') return true
  return Number.isInteger(value)
}
