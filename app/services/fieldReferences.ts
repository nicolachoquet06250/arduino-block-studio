import { blockDefinitions } from '#shared/data/blocks'
import { isOperationKey, newOperation } from '~/services/operations'
import { isValueBlockKey, makeBuiltin } from '~/services/builtins'
import type { BlockKey, ExpressionSide, DragPayload, FieldValue } from '#shared/types/blocks'
import type { useWorkspaceStore } from '~/stores/workspace'

type Workspace = Pick<ReturnType<typeof useWorkspaceStore>,
  'findBlock' | 'parameterValueForField' | 'matchingFunctionsForField' | 'functionValueForField'
  | 'matchingSymbolsForField' | 'canSetExpressionValue' | 'setExpressionValue'>

export function isReferenceSource(key: BlockKey, moving: boolean): boolean {
  return key === 'variable' || key === 'constant' || key === 'param' || key === 'function_call' ||
    (moving && key === 'for_loop') || isOperationKey(key) || isValueBlockKey(key)
}

/** Construct a copy for a value slot. A hover must never move or edit its source. */
function referenceValue(workspace: Workspace, payload: DragPayload, targetId: string, fieldName: string, path: readonly ExpressionSide[]): FieldValue | null {
  const source = payload.action === 'move' ? workspace.findBlock(payload.id) : undefined
  const key = payload.action === 'add' ? payload.key : source?.key
  if (!key) return null
  if (key === 'param') return workspace.parameterValueForField(targetId, fieldName, path, source?.id)
  if (key === 'for_loop' && source) return makeBuiltin('for_counter', { loopId: source.id })
  if (isValueBlockKey(key)) return makeBuiltin(key, source?.fields)
  if (key === 'function_call') {
    const functionId = source ? String(source.fields.functionId ?? '')
      : workspace.matchingFunctionsForField(targetId, fieldName, path)[0]?.id ?? ''
    return workspace.functionValueForField(targetId, fieldName, path, functionId, source?.id)
  }
  if (isOperationKey(key)) return newOperation(key,
    source?.fields.left ?? 0, source?.fields.right ?? (key === 'op_divide' || key === 'op_modulo' ? 1 : 0))
  if (key !== 'variable' && key !== 'constant') return null
  const choices = workspace.matchingSymbolsForField(key, targetId, fieldName, path)
  const name = String(source?.fields.name ?? (key === 'variable' ? 'compteur' : 'limite'))
  // A palette block is generic. An existing declaration may never be silently substituted.
  if (!choices.length || (source && !choices.includes(name))) return null
  return { kind: 'reference', symbol: key, mode: 'use', name: choices.includes(name) ? name : choices[0]! }
}

export function canDropReference(workspace: Workspace, payload: DragPayload, targetId: string, fieldName: string, path: readonly ExpressionSide[]): boolean {
  const value = referenceValue(workspace, payload, targetId, fieldName, path)
  return value !== null && workspace.canSetExpressionValue(targetId, fieldName, path, value)
}

export function applyReferenceDrop(workspace: Workspace, payload: DragPayload | null, targetId: string, fieldName: string, path: readonly ExpressionSide[] = []): boolean {
  if (!payload) return false
  const value = referenceValue(workspace, payload, targetId, fieldName, path)
  return value !== null && workspace.setExpressionValue(targetId, fieldName, path, value)
}

/** Decode the normal native DnD payload without trusting arbitrary JSON keys. */
export function parseReferencePayload(raw: string): DragPayload | null {
  if (!raw) return null
  if (raw === 'variable' || raw === 'constant' || raw === 'param' || raw === 'function_call' || isOperationKey(raw) || isValueBlockKey(raw)) return { action: 'add', key: raw }
  try {
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    const p = data as Record<string, unknown>
    if (p.action === 'add' && (p.key === 'variable' || p.key === 'constant' || p.key === 'param' || p.key === 'function_call' || (typeof p.key === 'string' && (isOperationKey(p.key) || isValueBlockKey(p.key))))) return { action: 'add', key: p.key }
    if (p.action === 'move' && typeof p.id === 'string') return { action: 'move', id: p.id }
  } catch { /* Not an expression payload. */ }
  return null
}

export function isBindableField(key: keyof typeof blockDefinitions, fieldName: string): boolean {
  const definition = blockDefinitions[key].fields?.find(f => f.name === fieldName)
  return !!definition && definition.type !== 'matrix_grid' &&
    !['name', 'mode', 'dataType', 'operator', 'functionId', 'edge', 'clockMode'].includes(fieldName)
}
