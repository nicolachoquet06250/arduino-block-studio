import type { DragPayload, ExpressionSide } from '#shared/types/blocks'
import type { useWorkspaceStore } from '~/stores/workspace'
import { applyReferenceDrop, canDropReference, isReferenceSource } from '~/services/fieldReferences'

type Workspace = ReturnType<typeof useWorkspaceStore>
type FieldTarget = {
  position: 'field'
  element: HTMLElement
  owner: string
  name: string
  path: ExpressionSide[]
}
type InsertionTarget = {
  position: 'above' | 'below' | 'inside'
  element: HTMLElement
  parentId: string | null
  index: number
}
export type DropTarget = FieldTarget | InsertionTarget

const fieldSelector = '[data-expression-owner][data-expression-field]'
const cardSelector = '[data-block-id]'
const zoneSelector = '[data-drop-inside]'

function isExpressionSide(side: string): side is ExpressionSide {
  return side === 'left' || side === 'right' || side.startsWith('arg_') || side.startsWith('builtin_')
}

// Explain a refused direct hit, but keep the surrounding magnetic halo quiet.
export function rejectedField(workspace: Workspace, payload: DragPayload, hit: Element | null) {
  const element = hit?.closest<HTMLElement>(fieldSelector)
  if (!element) return
  const { expressionOwner: owner, expressionField: name, expressionPath } = element.dataset
  const path = expressionPath ? expressionPath.split('.') : []
  if (!owner || !name || !path.every(isExpressionSide)) return
  const source = payload.action === 'move' ? workspace.findBlock(payload.id) : undefined
  if (source?.id === owner) return
  const expected = workspace.inputValueType(owner, name, path)
  if (expected && (source?.key === 'variable' || source?.key === 'constant')) {
    const symbol = workspace.symbolDeclarations(source.key).find(item => item.name === source.fields.name)
    if (symbol && symbol.dataType !== expected) {
      return { element, message: `« ${symbol.name} » est de type ${symbol.dataType}. Ce champ attend un ${expected}.` }
    }
  }
  return { element, message: expected ? `Ce champ attend une expression de type ${expected}.` : 'Ce champ attend une expression compatible.' }
}

function fieldAt(workspace: Workspace, payload: DragPayload, slot: HTMLElement): FieldTarget | null {
  const { expressionOwner: owner, expressionField: name, expressionPath } = slot.dataset
  const path = expressionPath ? expressionPath.split('.') : []
  if (!owner || !name || !path.every(isExpressionSide)) return null
  if (payload.action === 'move' && payload.id === owner) return null
  return canDropReference(workspace, payload, owner, name, path)
    ? { position: 'field', element: slot, owner, name, path }
    : null
}

function insertAt(workspace: Workspace, payload: DragPayload, element: HTMLElement, position: InsertionTarget['position']): InsertionTarget | null {
  let parentId = element.dataset.dropInside ?? workspace.activeFunctionId
  let index = -1
  if (position !== 'inside') {
    const block = workspace.findBlock(element.dataset.blockId ?? '')
    if (!block || block.key === 'function_def') return null
    parentId = block.parentId
    const siblings = parentId ? workspace.findBlock(parentId)?.children : workspace.blocks
    const i = siblings?.findIndex(b => b.id === block.id) ?? -1
    if (i < 0) return null
    index = i + (position === 'below' ? 1 : 0)
  }
  return workspace.canDropBlock(payload, parentId, index) ? { position, element, parentId, index } : null
}

// Client coordinates and bounding rectangles use the same CSS pixels, even on a
// zoomed or scrolled canvas. Only inspect the current card or immediate siblings.
export function resolveDropTarget(
  workspace: Workspace, payload: DragPayload, hit: Element | null, x: number, y: number, touch = false,
): DropTarget | null {
  const canvas = hit?.closest<HTMLElement>('#workspace')
  if (!hit || !canvas || !Number.isFinite(x) || !Number.isFinite(y)) return null
  // Dropping an incompatible value on an explicit slot must not move its source
  // beside the card, replace a parent expression or change a neighbouring field.
  const slot = hit.closest<HTMLElement>(fieldSelector)
  if (slot) return fieldAt(workspace, payload, slot)

  const surface = hit.closest<HTMLElement>(cardSelector + ',' + zoneSelector)
  const card = surface?.matches(cardSelector) ? surface : null
  const zone = surface ?? canvas.querySelector<HTMLElement>('#workspace-blocks') ?? canvas
  const radius = touch ? 26 : 18
  if (card) {
    const owner = card.dataset.blockId
    const key = payload.action === 'add' ? payload.key : workspace.findBlock(payload.id)?.key
    const bounds = card.getBoundingClientRect()
    const position = y < bounds.top + bounds.height / 2 ? 'above' : 'below'
    const edgeDistance = Math.min(Math.abs(y - bounds.top), Math.abs(y - bounds.bottom))
    // Prefer a nearby slot to the broad before/after hit area of a card.
    // The thin outer edge itself remains available for intentional reordering.
    if (key && edgeDistance > 4 && isReferenceSource(key, payload.action === 'move')) {
      const nearby: { slot: HTMLElement, distance: number }[] = []
      for (const candidate of card.querySelectorAll<HTMLElement>(fieldSelector)) {
        if (candidate.dataset.expressionOwner !== owner) continue
        const rect = candidate.getBoundingClientRect()
        if (!rect.width || !rect.height) continue
        const distance = distanceTo(rect, x, y)
        if (distance <= radius) nearby.push({ slot: candidate, distance })
      }
      nearby.sort((a, b) => a.distance - b.distance)
      let match: FieldTarget | null = null
      let closestDistance = radius
      for (const candidate of nearby) {
        if (candidate.distance > closestDistance) break
        const field = fieldAt(workspace, payload, candidate.slot)
        if (!field) continue
        // Two equally close operands cannot both be the intended destination.
        // A wrapper and its input may describe the very same field, though.
        if (match && (match.name !== field.name || match.path.join('.') !== field.path.join('.'))) return null
        match = field
        closestDistance = candidate.distance
      }
      if (nearby.length) return match
    }
    const children = card.querySelector<HTMLElement>(':scope > ' + zoneSelector)
    if (children) {
      const rect = children.getBoundingClientRect()
      if (rect.height && distanceTo(rect, x, y) <= Math.min(radius, edgeDistance)) {
        return insertAt(workspace, payload, children, 'inside')
      }
    }
    return insertAt(workspace, payload, card, position)
  }

  // At a gap, resolve the nearest seam rather than appending to the end of
  // the list. An illegal seam (e.g. between If and Else) stays unavailable.
  let nearest: { element: HTMLElement, position: 'above' | 'below', distance: number } | undefined
  for (const sibling of zone.querySelectorAll<HTMLElement>(':scope > ' + cardSelector)) {
    const rect = sibling.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    const dx = Math.max(rect.left - x, 0, x - rect.right)
    const top = Math.abs(rect.top - y)
    const bottom = Math.abs(y - rect.bottom)
    const distance = Math.hypot(dx, Math.min(top, bottom))
    if (distance > radius || (nearest && distance >= nearest.distance)) continue
    nearest = { element: sibling, position: top < bottom ? 'above' : 'below', distance }
  }
  if (nearest) return insertAt(workspace, payload, nearest.element, nearest.position)
  return insertAt(workspace, payload, zone, 'inside')
}

function distanceTo(rect: DOMRect, x: number, y: number): number {
  return Math.hypot(Math.max(rect.left - x, 0, x - rect.right), Math.max(rect.top - y, 0, y - rect.bottom))
}

export function commitDrop(workspace: Workspace, payload: DragPayload, target: DropTarget): boolean {
  if (target.position === 'field') return applyReferenceDrop(workspace, payload, target.owner, target.name, target.path)
  return payload.action === 'add'
    ? workspace.addBlock(payload.key, {}, target.parentId, target.index) !== null
    : workspace.moveBlock(payload.id, target.parentId, target.index)
}
