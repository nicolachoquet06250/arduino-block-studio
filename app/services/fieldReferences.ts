import { blockDefinitions } from '#shared/data/blocks'
import { isOperationKey } from '~/services/operations'
import { isValueBlockKey, makeBuiltin } from '~/services/builtins'
import type { ExpressionSide, DragPayload } from '#shared/types/blocks'
import type { useWorkspaceStore } from '~/stores/workspace'

type Workspace = ReturnType<typeof useWorkspaceStore>

/** A statement dropped on a value slot is copied as an immutable usage reference. */
export function applyReferenceDrop(workspace: Workspace, payload: DragPayload | null, targetId: string, fieldName: string, path: readonly ExpressionSide[] = []): boolean {
  if (!payload) return false
  // An operation is copied as an expression, keeping the palette/workspace source intact.
  const source = payload.action === 'move' ? workspace.findBlock(payload.id) : undefined
  const operationKey = payload.action === 'add' ? payload.key : source?.key
  if (payload.action === 'add' && payload.key === 'param') {
    return workspace.setCurrentParameterReference(targetId, fieldName, path)
  }
  if (source?.key === 'param') {
    return workspace.setParameterReference(targetId, fieldName, path, source.id)
  }
  if (operationKey === 'for_loop' && source?.key === 'for_loop') {
    return workspace.setBuiltinField(targetId, fieldName, path,
      makeBuiltin('for_counter', { loopId: source.id }))
  }
  if (operationKey && isValueBlockKey(operationKey)) {
    return workspace.setBuiltinField(targetId, fieldName, path,
      makeBuiltin(operationKey, source?.fields))
  }
  if (operationKey === 'function_call') {
    const functionId = payload.action === 'move' && source?.key === 'function_call'
      ? String(source.fields.functionId ?? '')
      : workspace.matchingFunctionsForField(targetId, fieldName, path)[0]?.id ?? ''
    return workspace.setFunctionValue(targetId, fieldName, path, functionId,
      payload.action === 'move' ? payload.id : undefined)
  }
  if (operationKey && isOperationKey(operationKey)) {
    return workspace.setOperationField(targetId, fieldName, path, operationKey,
      source?.fields.left ?? 0, source?.fields.right ?? (operationKey === 'op_divide' || operationKey === 'op_modulo' ? 1 : 0))
  }
  let key: 'variable' | 'constant'
  let name: string
  if (payload.action === 'add') {
    if (payload.key !== 'variable' && payload.key !== 'constant') return false
    key = payload.key
    name = key === 'variable' ? 'compteur' : 'limite'
  } else {
    const source = workspace.findBlock(payload.id)
    if (!source || (source.key !== 'variable' && source.key !== 'constant')) return false
    key = source.key
    name = String(source.fields.name ?? (key === 'variable' ? 'compteur' : 'limite'))
  }
  // A usage expression must refer to an existing declaration of the same symbol type.
  const choices = workspace.matchingSymbolsForField(key, targetId, fieldName, path)
  if (!choices.length) return false
  // A palette block is generic; a dragged declaration is not and must never be silently substituted.
  if (payload.action === 'move' && !choices.includes(name)) return false
  return workspace.setFieldReference(targetId, fieldName, key,
    payload.action === 'move' ? name : (choices.includes(name) ? name : choices[0]!), path)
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
