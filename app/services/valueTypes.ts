import { parameterTypes } from '#shared/types/blocks'
import type { FieldValue, ParameterDataType } from '#shared/types/blocks'

/** Exact Arduino type identity: no silent int/float/bool or signed/unsigned coercion. */
export function normalizeValueType(value: FieldValue | undefined, fallback: ParameterDataType = 'int'): ParameterDataType {
  return parameterTypes.includes(value as ParameterDataType) ? value as ParameterDataType : fallback
}

export function isArithmeticType(type: ParameterDataType): boolean {
  return type !== 'bool'
}

/** Bitwise results are integers and can be assigned to integer destinations.
 * Keep bool and real-valued types strict: those need an explicit converter. */
export function isIntegralType(type: ParameterDataType): boolean {
  return type === 'byte' || type === 'char' || type === 'short' || type === 'unsigned short' ||
    type === 'int' || type === 'unsigned int' || type === 'long' || type === 'unsigned long'
}

/** Number input literals have no declared block type; they are contextual to the destination. */
export function acceptsLiteralForType(value: FieldValue, type: ParameterDataType): boolean {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false
  if (type === 'bool') return value === 0 || value === 1
  if (type === 'float' || type === 'double') return true
  return Number.isInteger(value)
}
