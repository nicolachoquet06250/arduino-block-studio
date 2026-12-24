import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '#shared/types/blocks'
import type { ExpressionSide, FieldOperation, FieldReference, FieldValue, OperationKey, OperationSymbol } from '#shared/types/blocks'

export const operationSymbols: Record<OperationKey, OperationSymbol> = {
  op_add: '+', op_subtract: '-', op_multiply: '*', op_divide: '/', op_modulo: '%',
}
export const operationKeys = Object.keys(operationSymbols) as OperationKey[]
export function isOperationKey(key: string): key is OperationKey {
  return Object.prototype.hasOwnProperty.call(operationSymbols, key)
}
export function cloneExpression(value: FieldValue): FieldValue {
  if (Array.isArray(value)) return [...value]
  if (isFieldReference(value) || isFieldParameterReference(value)) return { ...value }
  if (isFieldBuiltin(value)) return { kind: 'builtin', key: value.key,
    args: Object.fromEntries(Object.entries(value.args).map(([key, arg]) => [key, cloneExpression(arg)])) }
  if (isFieldFunctionCall(value)) return { kind: 'function', functionId: value.functionId,
    args: Object.fromEntries(Object.entries(value.args).map(([key, arg]) => [key, cloneExpression(arg)])) }
  if (isFieldOperation(value)) return {
    kind: 'operation', operator: value.operator,
    left: cloneExpression(value.left), right: cloneExpression(value.right),
  }
  return value
}
export function newOperation(key: OperationKey, left: FieldValue = 0, right: FieldValue = 1): FieldOperation {
  return { kind: 'operation', operator: operationSymbols[key], left: cloneExpression(left), right: cloneExpression(right) }
}
export function referencesIn(value: FieldValue | undefined, depth = 0): FieldReference[] {
  if (depth > 8 || value === undefined) return []
  if (isFieldReference(value)) return [value]
  if (isFieldOperation(value)) return [
    ...referencesIn(value.left, depth + 1), ...referencesIn(value.right, depth + 1),
  ]
  if (isFieldFunctionCall(value) || isFieldBuiltin(value)) return Object.values(value.args).flatMap(arg => referencesIn(arg, depth + 1))
  return []
}
export function expressionAt(root: FieldValue | undefined, path: readonly ExpressionSide[]): FieldValue | undefined {
  let current = root
  for (const side of path) {
    if (isFieldOperation(current) && (side === 'left' || side === 'right')) current = current[side]
    else if (isFieldFunctionCall(current) && side.startsWith('arg_')) current = current.args[side]
    else if (isFieldBuiltin(current) && side.startsWith('builtin_')) current = current.args[side.slice(8)]
    else return undefined
  }
  return current
}
export function replaceExpression(root: FieldValue, path: readonly ExpressionSide[], next: FieldValue): FieldValue {
  if (!path.length) return cloneExpression(next)
  const [first, ...rest] = path
  if (!first) return cloneExpression(root)
  if (isFieldOperation(root) && (first === 'left' || first === 'right')) {
    return { ...root, [first]: replaceExpression(root[first], rest, next) }
  }
  if (isFieldFunctionCall(root) && first.startsWith('arg_') && first in root.args) {
    return { ...root, args: { ...root.args, [first]: replaceExpression(root.args[first]!, rest, next) } }
  }
  if (isFieldBuiltin(root) && first.startsWith('builtin_') && first.slice(8) in root.args) {
    const name = first.slice(8)
    return { ...root, args: { ...root.args, [name]: replaceExpression(root.args[name]!, rest, next) } }
  }
  return cloneExpression(root)
}
export function evaluateOperation(
  operation: FieldOperation,
  read: (value: FieldValue, depth: number) => number,
  depth = 0,
): number {
  if (depth > 8) return 0
  const left = read(operation.left, depth + 1)
  const right = read(operation.right, depth + 1)
  let result: number
  switch (operation.operator) {
    case '+': result = left + right; break
    case '-': result = left - right; break
    case '*': result = left * right; break
    case '/': result = right === 0 ? 0 : left / right; break
    case '%': result = Math.trunc(right) === 0 ? 0 : Math.trunc(left) % Math.trunc(right); break
    default: result = 0
  }
  return Number.isFinite(result) ? result : 0
}
