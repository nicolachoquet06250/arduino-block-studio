import { ref } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { useToast } from '~/composables/useToast'
import { useDragTrash } from '~/composables/useDragTrash'
import { applyReferenceDrop } from '~/services/fieldReferences'
import type { Block, BlockKey, DragPayload, ExpressionSide } from '#shared/types/blocks'

function readPayload(event: DragEvent): DragPayload | null {
  const raw = event.dataTransfer?.getData('text/plain')
  if (!raw) return null
  try {
    const p: unknown = JSON.parse(raw)
    if (typeof p === 'object' && p !== null && 'action' in p) {
      const candidate = p as Record<string, unknown>
      if (candidate.action === 'add' && typeof candidate.key === 'string' && candidate.key in blockDefinitions) return { action: 'add', key: candidate.key as BlockKey }
      if (candidate.action === 'move' && typeof candidate.id === 'string') return { action: 'move', id: candidate.id }
    }
  } catch {
    if (raw in blockDefinitions) return { action: 'add', key: raw as BlockKey }
  }
  return null
}

// Pointer events are required on touchscreens; the existing HTML5 mouse DnD stays intact.
// Gesture state is shared because palette and recursive workspace cards use separate composable instances.
interface TouchGesture {
  pointerId: number
  pointerType: string
  x: number
  y: number
  active: boolean
  ready: boolean
  timer: ReturnType<typeof setTimeout>
  source: HTMLElement
  key?: BlockKey
  blockId?: string
  onStart?: () => void
  preview?: HTMLElement
  target?: HTMLElement
}
const LONG_PRESS_MS = 1000
const MOVEMENT_TOLERANCE = 9
let gesture: TouchGesture | null = null
const trash = useDragTrash()
let suppressTouchClick = false
let suppressClickTimer: ReturnType<typeof setTimeout> | undefined

function finishGesture(event: PointerEvent, commit: boolean, workspace: ReturnType<typeof useWorkspaceStore>) {
  const g = gesture
  if (!g || event.pointerId !== g.pointerId) return
  gesture = null
  window.removeEventListener('pointermove', moveTouch)
  window.removeEventListener('pointerup', endTouch)
  window.removeEventListener('pointercancel', cancelTouch)
  window.removeEventListener('touchmove', preventTouchScroll)
  clearTimeout(g.timer)
  g.preview?.remove()
  g.target?.removeAttribute('data-touch-target')
  if (!g.active || !commit) { if (g.blockId) trash.end(); return }
  suppressTouchClick = true
  if (suppressClickTimer) clearTimeout(suppressClickTimer)
  suppressClickTimer = setTimeout(() => { suppressTouchClick = false }, 400)
  if (g.blockId && trash.drop(event.clientX, event.clientY)) return
  if (g.blockId) trash.end()
  const destination = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null
  if (!destination) return
  const slot = destination.closest<HTMLElement>('[data-expression-field][data-expression-owner]')
  if (slot) {
    const ownerId = slot.dataset.expressionOwner
    const fieldName = slot.dataset.expressionField
    if (ownerId && fieldName) {
      const payload: DragPayload | null = g.key ? { action: 'add', key: g.key } :
        g.blockId ? { action: 'move', id: g.blockId } : null
      const parts = slot.dataset.expressionPath?.split('.').filter(Boolean) ?? []
      const path = parts.filter((part): part is ExpressionSide => part === 'left' || part === 'right' || part.startsWith('arg_'))
      if (path.length === parts.length) applyReferenceDrop(workspace, payload, ownerId, fieldName, path)
    }
    return
  }
  const childZone = destination.closest<HTMLElement>('[data-drop-inside]')
  const card = destination.closest<HTMLElement>('[data-block-id]')
  const canvas = destination.closest<HTMLElement>('#workspace')
  let parentId: string | null = null
  let index = -1
  if (childZone) {
    parentId = childZone.dataset.dropInside ?? null
  } else if (card) {
    const targetId = card.dataset.blockId
    if (!targetId) return
    const target = workspace.findBlock(targetId)
    if (!target) return
    parentId = target.parentId
    const siblings = parentId ? workspace.findBlock(parentId)?.children : workspace.blocks
    if (!siblings) return
    const rect = card.getBoundingClientRect()
    index = siblings.findIndex(b => b.id === targetId) + (event.clientY > rect.top + rect.height / 2 ? 1 : 0)
  } else if (!canvas) {
    return // Outside valid targets: drop is cancelled without altering the tree.
  }
  if (parentId === null && workspace.activeFunctionId) parentId = workspace.activeFunctionId
  if (g.key) workspace.addBlock(g.key, {}, parentId, index)
  else if (g.blockId) workspace.moveBlock(g.blockId, parentId, index)
}

function preventTouchScroll(event: TouchEvent) {
  // Never interfere with native scrolling until the complete long-press has elapsed.
  if (gesture?.ready && event.cancelable) event.preventDefault()
}

function moveTouch(event: PointerEvent) {
  const g = gesture
  if (!g || g.pointerId !== event.pointerId) return
  const distance = Math.hypot(event.clientX - g.x, event.clientY - g.y)
  if (!g.ready) {
    // A swipe before the timeout is scrolling, not a drag. Let the browser handle it.
    if (distance > MOVEMENT_TOLERANCE) finishGesture(event, false, activeWorkspace!)
    return
  }
  if (!g.active && distance < MOVEMENT_TOLERANCE) return
  if (!g.active) {
    g.active = true
    g.onStart?.()
    if (g.blockId) trash.start(g.blockId)
    const preview = g.source.cloneNode(true) as HTMLElement
    preview.removeAttribute('id')
    preview.removeAttribute('draggable')
    preview.style.cssText = 'position:fixed;z-index:1000;pointer-events:none;opacity:.82;max-width:260px;min-width:130px;transform:translate(-50%,-50%);box-shadow:0 12px 24px #0007;'
    document.body.appendChild(preview)
    g.preview = preview
  }
  if (event.cancelable) event.preventDefault()
  if (g.preview) { g.preview.style.left = `${event.clientX}px`; g.preview.style.top = `${event.clientY}px` }
  if (g.blockId) trash.move(event.clientX, event.clientY)
  const element = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null
  const next = element?.closest<HTMLElement>('[data-expression-field], [data-drop-inside], [data-block-id], #workspace-blocks') ?? undefined
  if (next !== g.target) {
    g.target?.removeAttribute('data-touch-target')
    next?.setAttribute('data-touch-target', '')
    g.target = next
  }
  const viewport = element?.closest<HTMLElement>('main')
  if (viewport) {
    const r = viewport.getBoundingClientRect()
    if (event.clientY < r.top + 46) viewport.scrollTop -= 12
    if (event.clientY > r.bottom - 46) viewport.scrollTop += 12
    if (event.clientX < r.left + 34) viewport.scrollLeft -= 12
    if (event.clientX > r.right - 34) viewport.scrollLeft += 12
  }
}
function endTouch(event: PointerEvent) {
  if (!gesture) return
  // Deferred access is safe because this handler belongs to a single active gesture.
  finishGesture(event, true, activeWorkspace!)
}
function cancelTouch(event: PointerEvent) {
  if (activeWorkspace) finishGesture(event, false, activeWorkspace)
}
let activeWorkspace: ReturnType<typeof useWorkspaceStore> | undefined
function beginTouch(event: PointerEvent, source: HTMLElement, data: { key?: BlockKey; blockId?: string }, onStart?: () => void) {
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
  if (!event.isPrimary || gesture || event.button !== 0) return
  if ((event.target as HTMLElement).closest('input, select, textarea, button:not([data-palette-key]), [contenteditable]')) return
  gesture = { pointerId:event.pointerId, pointerType:event.pointerType, x:event.clientX, y:event.clientY, active:false, ready:false, source, ...data, onStart, timer: setTimeout(() => { if (gesture?.pointerId === event.pointerId) gesture.ready = true }, LONG_PRESS_MS) }
  window.addEventListener('pointermove', moveTouch, { passive:false })
  window.addEventListener('pointerup', endTouch)
  window.addEventListener('pointercancel', cancelTouch)
  window.addEventListener('touchmove', preventTouchScroll, { passive: false })
}

export function useBlockDnD() {
  const workspace = useWorkspaceStore()
  activeWorkspace = workspace
  const { showToast } = useToast()
  const hover = ref<'above' | 'below' | 'inside' | null>(null)

  function startPaletteDrag(event: DragEvent, key: BlockKey) {
    if (!event.dataTransfer) return
    event.dataTransfer.setData('text/plain', JSON.stringify({ action: 'add', key } satisfies DragPayload))
    event.dataTransfer.effectAllowed = 'copy'
  }
  function onMouseDragMove(event: DragEvent) {
    // Drag events are emitted by the source even when a dropzone stops dragover bubbling.
    // Some browsers report (0,0) for source drag events; ignore those coordinates.
    if (event.clientX !== 0 || event.clientY !== 0) trash.move(event.clientX, event.clientY)
  }
  // Capture a parameter drop before nested card handlers can move its declaration.
  // Dragging over a numeric input may target the input itself rather than its wrapper.
  function parameterSlotAt(event: DragEvent): HTMLElement | null {
    const selector = '[data-expression-field][data-expression-owner]'
    const direct = event.target instanceof Element
      ? event.target.closest<HTMLElement>(selector) : null
    if (direct) return direct
    return document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>(selector) ?? null
  }
  function onParamDragOver(event: DragEvent) {
    if (!parameterSlotAt(event)) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  }
  function onParamValueDrop(event: DragEvent) {
    if (!event.dataTransfer || !(event.target instanceof Element)) return
    const slot = parameterSlotAt(event)
    if (!slot) return
    const payload = readPayload(event)
    if (!payload || payload.action !== 'move' || workspace.findBlock(payload.id)?.key !== 'param') return
    const owner = slot.dataset.expressionOwner
    const name = slot.dataset.expressionField
    const pieces = slot.dataset.expressionPath?.split('.').filter(Boolean) ?? []
    const path = pieces.filter((part): part is ExpressionSide => part === 'left' || part === 'right' || part.startsWith('arg_'))
    if (!owner || !name || path.length !== pieces.length) return
    if (applyReferenceDrop(workspace, payload, owner, name, path)) {
      event.preventDefault()
      event.stopPropagation()
      endMouseDrag()
    }
  }
  function endMouseDrag() {
    trash.end()
    window.removeEventListener('dragover', onMouseDragMove, true)
    window.removeEventListener('drag', onMouseDragMove, true)
    window.removeEventListener('dragend', endMouseDrag)
    window.removeEventListener('drop', endMouseDrag)
    window.removeEventListener('drop', onParamValueDrop, true)
    window.removeEventListener('dragover', onParamDragOver, true)
  }
  function startBlockDrag(event: DragEvent, id: string) {
    if (!event.dataTransfer) return
    event.stopPropagation()
    event.dataTransfer.setData('text/plain', JSON.stringify({ action: 'move', id } satisfies DragPayload))
    // Value-capable blocks must support both moving as statements and copying into
    // an expression field. "move" alone rejects a target requesting dropEffect="copy".
    const key = workspace.findBlock(id)?.key
    const copyable = key === 'param' || key === 'variable' || key === 'constant' ||
      key === 'op_add' || key === 'op_subtract' || key === 'op_multiply' ||
      key === 'op_divide' || key === 'op_modulo' || key === 'function_call'
    event.dataTransfer.effectAllowed = copyable ? 'copyMove' : 'move'
    trash.start(id)
    if (workspace.findBlock(id)?.key === 'param') {
      window.addEventListener('dragover', onParamDragOver, true)
      window.addEventListener('drop', onParamValueDrop, true)
    }
    window.addEventListener('dragover', onMouseDragMove, true)
    window.addEventListener('drag', onMouseDragMove, true)
    window.addEventListener('dragend', endMouseDrag, { once: true })
    window.addEventListener('drop', endMouseDrag, { once: true })
  }
  function acceptDrag(event: DragEvent, position: 'above' | 'below' | 'inside' = 'inside') {
    event.preventDefault()
    event.stopPropagation()
    hover.value = position
  }
  function drop(event: DragEvent, parentId: string | null, index = -1) {
    event.preventDefault()
    event.stopPropagation()
    hover.value = null
    const payload = readPayload(event)
    if (!payload) return
    const owner = parentId ?? workspace.activeFunctionId
    const ok = payload.action === 'add'
      ? workspace.addBlock(payload.key, {}, owner, index) !== null
      : workspace.moveBlock(payload.id, owner, index)
    if (payload.action === 'move') endMouseDrag()
    if (!ok) showToast('Déplacement impossible : destination invalide ou imbrication circulaire.', 'error')
  }
  function dropBeside(event: DragEvent, block: Block) {
    const parent = block.parentId ? workspace.findBlock(block.parentId) : undefined
    const list = parent ? parent.children : workspace.blocks
    const index = list.findIndex(item => item.id === block.id)
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const position = event.clientY - rect.top < rect.height / 2 ? 'above' : 'below'
    drop(event, block.parentId, index + (position === 'below' ? 1 : 0))
  }
  function startTouchPaletteDrag(event: PointerEvent, key: BlockKey, onStart?: () => void) {
    beginTouch(event, event.currentTarget as HTMLElement, { key }, onStart)
  }
  function startTouchBlockDrag(event: PointerEvent, id: string) {
    beginTouch(event, (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-block-id]')!, { blockId:id })
  }
  function consumeTouchClick() {
    if (!suppressTouchClick) return false
    suppressTouchClick = false
    return true
  }
  return { hover, startPaletteDrag, startBlockDrag, startTouchPaletteDrag, startTouchBlockDrag, consumeTouchClick, acceptDrag, drop, dropBeside }
}
