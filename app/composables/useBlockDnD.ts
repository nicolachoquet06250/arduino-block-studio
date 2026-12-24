import { getCurrentScope, onScopeDispose, ref } from 'vue'
import { blockDefinitions } from '#shared/data/blocks'
import { useWorkspaceStore } from '~/stores/workspace'
import { useToast } from '~/composables/useToast'
import { useDragTrash } from '~/composables/useDragTrash'
import { isReferenceSource } from '~/services/fieldReferences'
import { commitDrop, rejectedField, resolveDropTarget, type DropTarget } from '~/services/dropMagnet'
import blockColors from '~/assets/css/blockColors.module.css'
import magnet from '~/assets/css/dropMagnet.module.css'
import type { Block, BlockKey, DragPayload } from '#shared/types/blocks'

type Workspace = ReturnType<typeof useWorkspaceStore>
let highlighted: HTMLElement | null = null
let rejected: HTMLElement | null = null

function highlight(target: DropTarget | null, error?: ReturnType<typeof rejectedField>) {
  if (rejected && rejected !== error?.element) {
    rejected.classList.remove(magnet.rejected!)
    rejected.removeAttribute('data-drop-error')
  }
  rejected = error?.element ?? null
  if (error) {
    error.element.dataset.dropError = error.message
    error.element.classList.add(magnet.rejected!)
  }
  if (highlighted && highlighted !== target?.element) {
    highlighted.classList.remove(magnet.target!)
    highlighted.removeAttribute('data-drop-magnet')
  }
  highlighted = target?.element ?? null
  if (target) {
    target.element.dataset.dropMagnet = target.position
    target.element.classList.add(magnet.target!)
  }
}

function readPayload(event: DragEvent): DragPayload | null {
  const raw = event.dataTransfer?.getData('text/plain')
  if (!raw) return null
  try {
    const p: unknown = JSON.parse(raw)
    if (typeof p === 'object' && p !== null && 'action' in p) {
      const candidate = p as Record<string, unknown>
      if (candidate.action === 'add' && typeof candidate.key === 'string' && Object.prototype.hasOwnProperty.call(blockDefinitions, candidate.key)) return { action: 'add', key: candidate.key as BlockKey }
      if (candidate.action === 'move' && typeof candidate.id === 'string') return { action: 'move', id: candidate.id }
    }
  } catch {
    if (Object.prototype.hasOwnProperty.call(blockDefinitions, raw)) return { action: 'add', key: raw as BlockKey }
  }
  return null
}

// Pointer events are required on touchscreens; the existing HTML5 mouse DnD stays intact.
// Gesture state is shared because palette and recursive workspace cards use separate composable instances.
interface TouchGesture {
  pointerId: number
  workspace: Workspace
  x: number
  y: number
  active: boolean
  ready: boolean
  timer: ReturnType<typeof setTimeout>
  source: HTMLElement
  payload: DragPayload
  onStart?: () => void
  preview?: { element: HTMLElement, halfWidth: number }
}
const LONG_PRESS_MS = 1000
const MOVEMENT_TOLERANCE = 9
let gesture: TouchGesture | null = null
const trash = useDragTrash()
let suppressTouchClickUntil = 0

function clearGesture(g: TouchGesture) {
  gesture = null
  window.removeEventListener('pointermove', moveTouch)
  window.removeEventListener('pointerup', endTouch)
  window.removeEventListener('pointercancel', cancelTouch)
  window.removeEventListener('touchmove', preventTouchScroll)
  clearTimeout(g.timer)
  g.preview?.element.remove()
  highlight(null)
}

function finishGesture(event: PointerEvent, commit: boolean) {
  const g = gesture
  if (!g || event.pointerId !== g.pointerId) return
  clearGesture(g)
  if (!g.active || !commit) { trash.end(); return }
  suppressTouchClickUntil = Date.now() + 400
  const { clientX: x, clientY: y } = event
  if (g.payload.action === 'move' && trash.drop(x, y)) return
  const hit = document.elementFromPoint(x, y)
  const target = resolveDropTarget(g.workspace, g.payload, hit, x, y, true)
  if (target) commitDrop(g.workspace, g.payload, target)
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
    if (distance > MOVEMENT_TOLERANCE) finishGesture(event, false)
    return
  }
  if (!g.active && distance < MOVEMENT_TOLERANCE) return
  if (!g.active) {
    const key = g.payload.action === 'add' ? g.payload.key : g.workspace.findBlock(g.payload.id)?.key
    if (!key) return finishGesture(event, false)
    g.active = true
    g.onStart?.()
    if (g.payload.action === 'move') trash.start(g.payload.id)
    // A compact label leaves the target visible and avoids duplicating controls,
    // IDs and nested blocks (cloned selects can also show the wrong option).
    const definition = blockDefinitions[key]
    const preview = document.createElement('div')
    preview.classList.add(magnet.preview!, blockColors[definition.color]!)
    preview.textContent = definition.title
    preview.inert = true
    preview.setAttribute('aria-hidden', 'true')
    document.body.appendChild(preview)
    g.preview = { element: preview, halfWidth: preview.offsetWidth / 2 }
  }
  if (event.cancelable) event.preventDefault()
  if (g.preview) {
    const { element, halfWidth } = g.preview
    const margin = halfWidth + 8
    element.style.left = `${Math.max(margin, Math.min(event.clientX, window.innerWidth - margin))}px`
    element.style.top = `${event.clientY}px`
    element.style.transform = event.clientY < 72 ? 'translate(-50%, 32px)' : 'translate(-50%, calc(-100% - 32px))'
  }
  if (g.payload.action === 'move') trash.move(event.clientX, event.clientY)
  const element = document.elementFromPoint(event.clientX, event.clientY)
  const viewport = element?.closest<HTMLElement>('main')
  if (viewport) {
    const r = viewport.getBoundingClientRect()
    if (event.clientY < r.top + 46) viewport.scrollTop -= 12
    if (event.clientY > r.bottom - 46) viewport.scrollTop += 12
    if (event.clientX < r.left + 34) viewport.scrollLeft -= 12
    if (event.clientX > r.right - 34) viewport.scrollLeft += 12
  }
  const hit = viewport ? document.elementFromPoint(event.clientX, event.clientY) : element
  const target = resolveDropTarget(g.workspace, g.payload, hit, event.clientX, event.clientY, true)
  highlight(target, target ? undefined : rejectedField(g.workspace, g.payload, hit))
}
function endTouch(event: PointerEvent) { finishGesture(event, true) }
function cancelTouch(event: PointerEvent) { finishGesture(event, false) }

let stopMouse: (() => void) | undefined

export function useBlockDnD() {
  const workspace = useWorkspaceStore()
  const { showToast } = useToast()
  const hover = ref<'above' | 'below' | 'inside' | null>(null)
  let touchSource: HTMLElement | undefined
  let nativePayload: DragPayload | undefined

  function beginTouch(event: PointerEvent, source: HTMLElement, payload: DragPayload, onStart?: () => void) {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    if (!event.isPrimary || gesture || event.button !== 0) return
    if ((event.target as HTMLElement).closest('input, select, textarea, button:not([data-palette-key]), [contenteditable]')) return
    stopMouse?.()
    touchSource = source
    gesture = {
      pointerId: event.pointerId, workspace, x: event.clientX, y: event.clientY, active: false, ready: false,
      source, payload, onStart,
      timer: setTimeout(() => { if (gesture?.pointerId === event.pointerId) gesture.ready = true }, LONG_PRESS_MS),
    }
    window.addEventListener('pointermove', moveTouch, { passive: false })
    window.addEventListener('pointerup', endTouch)
    window.addEventListener('pointercancel', cancelTouch)
    window.addEventListener('touchmove', preventTouchScroll, { passive: false })
  }

  function startPaletteDrag(event: DragEvent, key: BlockKey) {
    beginMouse(event, { action: 'add', key })
  }
  function startBlockDrag(event: DragEvent, id: string) {
    event.stopPropagation()
    beginMouse(event, { action: 'move', id })
  }
  function beginMouse(event: DragEvent, payload: DragPayload) {
    if (!event.dataTransfer || gesture) return
    stopMouse?.()
    nativePayload = payload
    stopMouse = endMouseDrag
    event.dataTransfer.setData('text/plain', JSON.stringify(payload))
    if (payload.action === 'add') event.dataTransfer.effectAllowed = 'copy'
    else {
      const key = workspace.findBlock(payload.id)?.key
      event.dataTransfer.effectAllowed = key && isReferenceSource(key, true) ? 'copyMove' : 'move'
      trash.start(payload.id)
    }
    // DataTransfer is protected until drop. Keep only the payload, never a
    // second tree, and re-resolve against current geometry on release.
    window.addEventListener('dragover', overWorkspace, true)
    window.addEventListener('drop', dropOnWorkspace, true)
    window.addEventListener('drag', onMouseDragMove, true)
    window.addEventListener('dragleave', leaveWorkspace, true)
    window.addEventListener('dragend', endMouseDrag, true)
    window.addEventListener('drop', endMouseDrag)
    window.addEventListener('blur', endMouseDrag)
  }
  function onMouseDragMove(event: DragEvent) {
    if (event.clientX || event.clientY) trash.move(event.clientX, event.clientY)
  }
  function leaveWorkspace(event: DragEvent) {
    if (!(event.relatedTarget instanceof Element && event.relatedTarget.closest('#workspace'))) highlight(null)
  }
  function overWorkspace(event: DragEvent) {
    onMouseDragMove(event)
    if (!nativePayload || !(event.target instanceof Element) || !event.target.closest('#workspace')) {
      highlight(null)
      return
    }
    const target = resolveDropTarget(workspace, nativePayload, event.target, event.clientX, event.clientY)
    highlight(target, target ? undefined : rejectedField(workspace, nativePayload, event.target))
    event.stopPropagation()
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = !target ? 'none'
      : target.position === 'field' || nativePayload.action === 'add' ? 'copy' : 'move'
  }
  function dropOnWorkspace(event: DragEvent) {
    if (!nativePayload || !(event.target instanceof Element) || !event.target.closest('#workspace')) return
    event.stopPropagation()
    event.preventDefault()
    const payload = readPayload(event)
    const expected = nativePayload
    endMouseDrag()
    if (!payload || (payload.action === 'move'
      ? expected.action !== 'move' || payload.id !== expected.id
      : expected.action !== 'add' || payload.key !== expected.key)) return
    const target = resolveDropTarget(workspace, payload, event.target, event.clientX, event.clientY)
    if (target && !commitDrop(workspace, payload, target)) showToast('Déplacement impossible : destination invalide ou imbrication circulaire.', 'error')
  }
  function endMouseDrag() {
    if (!nativePayload) return
    nativePayload = undefined
    stopMouse = undefined
    highlight(null)
    trash.end()
    window.removeEventListener('dragover', overWorkspace, true)
    window.removeEventListener('drop', dropOnWorkspace, true)
    window.removeEventListener('drag', onMouseDragMove, true)
    window.removeEventListener('dragleave', leaveWorkspace, true)
    window.removeEventListener('dragend', endMouseDrag, true)
    window.removeEventListener('drop', endMouseDrag)
    window.removeEventListener('blur', endMouseDrag)
  }
  if (getCurrentScope()) onScopeDispose(() => {
    endMouseDrag()
    if (gesture && gesture.source === touchSource) {
      clearGesture(gesture)
      trash.end()
    }
  })

  // Keep the direct handlers for drops from an external data transfer.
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
    stopMouse?.()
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
    beginTouch(event, event.currentTarget as HTMLElement, { action: 'add', key }, onStart)
  }
  function startTouchBlockDrag(event: PointerEvent, id: string) {
    beginTouch(event, (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-block-id]')!, { action: 'move', id })
  }
  function consumeTouchClick() {
    if (Date.now() >= suppressTouchClickUntil) return false
    suppressTouchClickUntil = 0
    return true
  }
  return { hover, startPaletteDrag, startBlockDrag, startTouchPaletteDrag, startTouchBlockDrag, consumeTouchClick, acceptDrag, drop, dropBeside }
}
