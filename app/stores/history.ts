import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import type { Block } from '#shared/types/blocks'
import { useWorkspaceStore } from '~/stores/workspace'

const HISTORY_LIMIT = 60
interface Snapshot {
  blocks: Block[]
  activeFunctionId: string | null
  recordedAt: number
}
function cloneBlocks(blocks: Block[]): Block[] {
  return JSON.parse(JSON.stringify(blocks)) as Block[]
}

export const useHistoryStore = defineStore('history', () => {
  const workspace = useWorkspaceStore()
  const past = ref<Snapshot[]>([])
  const future = ref<Snapshot[]>([])
  const present = ref<Snapshot | null>(null)
  const initialized = ref(false)
  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)
  const timeline = computed(() => [...past.value, ...(present.value ? [present.value] : []), ...[...future.value].reverse()])
  const currentIndex = computed(() => past.value.length)
  let applying = false
  let pending = false

  function snapshot(): Snapshot {
    return {
      blocks: cloneBlocks(workspace.blocks),
      activeFunctionId: workspace.activeFunctionId,
      recordedAt: Date.now(),
    }
  }
  function sameCode(a: Snapshot, b: Snapshot): boolean {
    return JSON.stringify(a.blocks) === JSON.stringify(b.blocks)
  }
  function reset(): void {
    pending = false
    past.value = []
    future.value = []
    present.value = snapshot()
    initialized.value = true
  }
  function capture(): void {
    pending = false
    if (!initialized.value || applying || !present.value) return
    const current = snapshot()
    if (sameCode(present.value, current)) {
      present.value.activeFunctionId = current.activeFunctionId
      return
    }
    past.value.push(present.value)
    if (past.value.length > HISTORY_LIMIT) past.value.shift()
    present.value = current
    future.value = []
  }
  function scheduleCapture(): void {
    if (!initialized.value || applying || pending) return
    pending = true
    queueMicrotask(() => { if (pending) capture() })
  }
  function apply(state: Snapshot) {
    applying = true
    try {
      workspace.blocks = cloneBlocks(state.blocks)
      workspace.activeFunctionId = state.activeFunctionId
    } finally {
      applying = false
    }
  }
  function undo(): boolean {
    if (pending) capture()
    if (!present.value || past.value.length === 0) return false
    future.value.push(present.value)
    present.value = past.value.pop()!
    apply(present.value)
    return true
  }
  function redo(): boolean {
    if (pending) capture()
    if (!present.value || future.value.length === 0) return false
    past.value.push(present.value)
    present.value = future.value.pop()!
    apply(present.value)
    return true
  }
  function jumpTo(index: number): boolean {
    if (pending) capture()
    const states = timeline.value
    if (!Number.isInteger(index) || index < 0 || index >= states.length || index === currentIndex.value) return false
    past.value = states.slice(0, index)
    present.value = states[index]!
    future.value = states.slice(index + 1).reverse()
    apply(present.value)
    return true
  }
  watch(() => [workspace.blocks, workspace.activeFunctionId], scheduleCapture, { deep: true, flush: 'sync' })
  return {
    past, future, present, initialized, canUndo, canRedo, timeline, currentIndex,
    reset, undo, redo, jumpTo, capture,
  }
})
