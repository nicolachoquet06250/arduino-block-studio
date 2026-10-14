import { ref } from 'vue'
import { useWorkspaceStore } from '@/stores/workspace'

// The desktop HTML5 drag and the touch gesture share the same temporary drop target.
const blockId = ref<string | null>(null)
const visible = ref(false)
const over = ref(false)

const PROXIMITY = 125

function containsPoint(element: Element | null, x: number, y: number): boolean {
  if (!element) return false
  const rect = element.getBoundingClientRect()
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
}

function nearTrigger(x: number, y: number): boolean {
  const trigger = document.querySelector('[data-trash-trigger]')
  if (!trigger) return false
  const rect = trigger.getBoundingClientRect()
  return x >= rect.left - PROXIMITY && x <= rect.right + PROXIMITY &&
    y >= rect.top - PROXIMITY && y <= rect.bottom + PROXIMITY
}

export function useDragTrash() {
  function start(id: string) {
    blockId.value = id
    visible.value = false
    over.value = false
  }

  function move(x: number, y: number) {
    if (!blockId.value) return
    const zone = document.querySelector('[data-trash-drop-zone]')
    over.value = containsPoint(zone, x, y)
    visible.value = over.value || nearTrigger(x, y)
  }

  function drop(x: number, y: number): boolean {
    const id = blockId.value
    const hit = id !== null && containsPoint(document.querySelector('[data-trash-drop-zone]'), x, y)
    let removed = false
    if (hit && id) removed = useWorkspaceStore().removeBlock(id)
    end()
    return removed
  }

  function end() {
    blockId.value = null
    visible.value = false
    over.value = false
  }

  return { blockId, visible, over, start, move, drop, end }
}
