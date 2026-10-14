import { ref } from 'vue'
import { blockDefinitions } from '@/data/blocks'
import { useWorkspaceStore } from '@/stores/workspace'
import { useToast } from '@/composables/useToast'
import type { Block, BlockKey, DragPayload } from '@/types/blocks'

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

export function useBlockDnD() {
  const workspace = useWorkspaceStore()
  const { showToast } = useToast()
  const hover = ref<'above' | 'below' | 'inside' | null>(null)

  function startPaletteDrag(event: DragEvent, key: BlockKey) {
    if (!event.dataTransfer) return
    event.dataTransfer.setData('text/plain', JSON.stringify({ action: 'add', key } satisfies DragPayload))
    event.dataTransfer.effectAllowed = 'copy'
  }
  function startBlockDrag(event: DragEvent, id: string) {
    if (!event.dataTransfer) return
    event.stopPropagation()
    event.dataTransfer.setData('text/plain', JSON.stringify({ action: 'move', id } satisfies DragPayload))
    event.dataTransfer.effectAllowed = 'move'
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
    const ok = payload.action === 'add'
      ? workspace.addBlock(payload.key, {}, parentId, index) !== null
      : workspace.moveBlock(payload.id, parentId, index)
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
  return { hover, startPaletteDrag, startBlockDrag, acceptDrag, drop, dropBeside }
}
