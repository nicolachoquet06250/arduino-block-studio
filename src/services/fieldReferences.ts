import { blockDefinitions } from '@/data/blocks'
import type { DragPayload } from '@/types/blocks'
import type { useWorkspaceStore } from '@/stores/workspace'

type Workspace = ReturnType<typeof useWorkspaceStore>

/** A statement dropped on a value slot is copied as an immutable usage reference. */
export function applyReferenceDrop(workspace: Workspace, payload: DragPayload | null, targetId: string, fieldName: string): boolean {
  if (!payload) return false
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
  const choices = workspace.declaredSymbols(key)
  if (!choices.length) return false
  return workspace.setFieldReference(targetId, fieldName, key, choices.includes(name) ? name : choices[0]!)
}

/** Decode the normal native DnD payload without trusting arbitrary JSON keys. */
export function parseReferencePayload(raw: string): DragPayload | null {
  if (!raw) return null
  if (raw === 'variable' || raw === 'constant') return { action: 'add', key: raw }
  try {
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    const p = data as Record<string, unknown>
    if (p.action === 'add' && (p.key === 'variable' || p.key === 'constant')) return { action: 'add', key: p.key }
    if (p.action === 'move' && typeof p.id === 'string') return { action: 'move', id: p.id }
  } catch { /* Not an expression payload. */ }
  return null
}

export function isBindableField(key: keyof typeof blockDefinitions, fieldName: string): boolean {
  const definition = blockDefinitions[key].fields?.find(f => f.name === fieldName)
  return !!definition && definition.type !== 'matrix_grid' &&
    !['name', 'mode', 'dataType', 'operator'].includes(fieldName)
}
