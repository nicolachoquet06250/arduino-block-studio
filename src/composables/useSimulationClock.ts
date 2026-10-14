import { onScopeDispose, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import type { Block } from '@/types/blocks'

interface Frame { blocks: Block[]; position: number }

export function useSimulationClock() {
  const workspace = useWorkspaceStore()
  const simulator = useSimulatorStore()
  const { running } = storeToRefs(simulator)
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let phase: 'setup' | 'loop' = 'setup'
  let loopBlocks: Block[] = []
  let stack: Frame[] = []

  function stop() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (running.value) {
      running.value = false
      simulator.appendSerial('[Simulation arrêtée]')
    }
    simulator.reset()
  }
  function schedule(ms: number) { timer = setTimeout(next, ms) }
  function push(blocks: Block[]) { if (blocks.length) stack.push({ blocks, position: 0 }) }

  function selectBranch(first: Block, frame: Frame): Block | undefined {
    const chain: Block[] = [first]
    while (frame.position < frame.blocks.length) {
      const next = frame.blocks[frame.position]
      if (!next || (next.key !== 'else_if' && next.key !== 'else')) break
      chain.push(next)
      frame.position++
      if (next.key === 'else') break
    }
    return chain.find(branch => branch.key === 'else' || simulator.matchesCondition(branch))
  }

  function next() {
    if (!running.value || disposed) return
    let visited = 0
    const limit = Math.max(100, workspace.blockCount * 4)
    while (visited++ < limit) {
      if (!stack.length) {
        if (phase === 'setup') phase = 'loop'
        if (!loopBlocks.length) { schedule(100); return }
        push(loopBlocks)
      }
      const frame = stack[stack.length - 1]!
      if (frame.position >= frame.blocks.length) { stack.pop(); continue }
      const block = frame.blocks[frame.position++]!
      if (block.key === 'if') {
        const chosen = selectBranch(block, frame)
        if (chosen) push(chosen.children)
        continue
      }
      if (block.key === 'else_if' || block.key === 'else') continue
      if (block.key === 'setup' || block.key === 'loop') { push(block.children); continue }
      if (block.key === 'delay') {
        schedule(Math.max(0, Math.min(60000, simulator.readNumber(block.fields.ms))))
        return
      }
      simulator.execute(block)
      schedule(250)
      return
    }
    schedule(100)
  }
  // Preserve the original immediate Setup semantics while evaluating conditional branches.
  function executeSetup(blocks: Block[]) {
    const frame: Frame = { blocks, position: 0 }
    while (frame.position < blocks.length) {
      const block = blocks[frame.position++]!
      if (block.key === 'if') {
        const branch = selectBranch(block, frame)
        if (branch) executeSetup(branch.children)
      } else if (block.key === 'setup' || block.key === 'loop') {
        executeSetup(block.children)
      } else if (block.key !== 'else_if' && block.key !== 'else' && block.key !== 'delay') {
        simulator.execute(block)
      }
    }
  }
  function start() {
    stop()
    phase = 'setup'
    const setup = workspace.blocks.filter(b => b.key === 'setup').flatMap(b => b.children)
    loopBlocks = [...workspace.blocks.filter(b => b.key === 'loop').flatMap(b => b.children),
      ...workspace.blocks.filter(b => b.key !== 'setup' && b.key !== 'loop')]
    stack = []
    executeSetup(setup)
    phase = 'loop'
    running.value = true
    simulator.appendSerial('[Démarrage de la simulation...]')
    schedule(0)
  }
  function toggle() { if (running.value) stop(); else start() }
  watch(() => workspace.blocks, () => { if (running.value) start() }, { deep: true })
  onScopeDispose(() => { disposed = true; if (timer !== undefined) clearTimeout(timer); simulator.running = false })
  return { start, stop, toggle }
}
