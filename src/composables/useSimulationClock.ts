import { onScopeDispose, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import type { Block } from '@/types/blocks'

interface Frame { blocks: Block[]; position: number; functionScope?: boolean }

export function useSimulationClock() {
  const workspace = useWorkspaceStore()
  const simulator = useSimulatorStore()
  const { running } = storeToRefs(simulator)
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let phase: 'setup' | 'loop' = 'setup'
  let loopBlocks: Block[] = []
  let stack: Frame[] = []
  let callDepth = 0

  function stop() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (running.value) {
      running.value = false
      simulator.appendSerial('[Simulation arrêtée]')
    }
    simulator.reset()
    callDepth = 0
    stack = []
  }
  function schedule(ms: number) { timer = setTimeout(next, ms) }
  function push(blocks: Block[], functionScope = false) {
    if (blocks.length || functionScope) stack.push({blocks, position: 0, functionScope})
  }
  function enterFunction(block: Block): boolean {
    const fn = workspace.functions.find(item => item.id === String(block.fields.functionId))
    if (!fn || callDepth >= 16) return false
    const args: Record<string, number> = {}
    for (const param of workspace.functionParameters(fn.id)) {
      args[param.id] = simulator.readNumber(block.fields[`arg_${param.id}`] ?? 0)
    }
    simulator.pushParams(args)
    callDepth++
    push(fn.children.filter(child => child.key !== 'param'), true)
    return true
  }
  function leaveFrame() {
    const frame = stack.pop()
    if (frame?.functionScope) {
      simulator.popParams()
      callDepth--
    }
  }
  function returnFromFunction() {
    while (stack.length) {
      const scope = stack[stack.length - 1]?.functionScope
      leaveFrame()
      if (scope) break
    }
  }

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
      if (frame.position >= frame.blocks.length) { leaveFrame(); continue }
      const block = frame.blocks[frame.position++]!
      if (block.key === 'if') {
        const chosen = selectBranch(block, frame)
        if (chosen) push(chosen.children)
        continue
      }
      if (block.key === 'else_if' || block.key === 'else') continue
      if (block.key === 'function_call') { enterFunction(block); continue }
      if (block.key === 'function_return') { returnFromFunction(); continue }
      if (block.key === 'function_def' || block.key === 'param') continue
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
  // Setup retains immediate execution. Function calls here also execute synchronously.
  function executeImmediate(blocks: Block[], depth = 0): boolean {
    if (depth > 16) return false
    const frame: Frame = { blocks, position: 0 }
    while (frame.position < blocks.length) {
      const block = blocks[frame.position++]!
      if (block.key === 'if') {
        const branch = selectBranch(block, frame)
        if (branch && executeImmediate(branch.children, depth + 1)) return true
      } else if (block.key === 'function_return') {
        return true
      } else if (block.key === 'function_call') {
        const fn = workspace.functions.find(item => item.id === String(block.fields.functionId))
        if (!fn || depth >= 16) continue
        const args: Record<string, number> = {}
        for (const param of workspace.functionParameters(fn.id)) {
          args[param.id] = simulator.readNumber(block.fields[`arg_${param.id}`] ?? 0)
        }
        simulator.pushParams(args)
        executeImmediate(fn.children.filter(b => b.key !== 'param'), depth + 1)
        simulator.popParams()
      } else if (block.key === 'setup' || block.key === 'loop') {
        if (executeImmediate(block.children, depth + 1)) return true
      } else if (block.key !== 'else_if' && block.key !== 'else' &&
        block.key !== 'delay' && block.key !== 'param' && block.key !== 'function_def') {
        simulator.execute(block)
      }
    }
    return false
  }
  function executeSetup(blocks: Block[]) { executeImmediate(blocks) }
  function start() {
    stop()
    phase = 'setup'
    const setup = workspace.blocks.filter(b => b.key === 'setup').flatMap(b => b.children)
    loopBlocks = [...workspace.blocks.filter(b => b.key === 'loop').flatMap(b => b.children),
      ...workspace.blocks.filter(b => b.key !== 'setup' && b.key !== 'loop' && b.key !== 'function_def')]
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
