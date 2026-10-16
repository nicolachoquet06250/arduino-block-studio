import { onScopeDispose, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import type { Block } from '@/types/blocks'

interface Repeat {
  kind: 'for' | 'while'; block: Block; index: number; step: number; end: number; count: number
}
interface Frame { blocks: Block[]; position: number; functionScope?: boolean; repeat?: Repeat }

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
    if (frame?.repeat?.kind === 'for') simulator.clearForCounter(frame.repeat.block.id)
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

  function enterRepeat(block: Block) {
    if (block.key === 'for_loop') {
      const from = simulator.readNumber(block.fields.start)
      const end = simulator.readNumber(block.fields.end)
      const raw = Math.trunc(simulator.readNumber(block.fields.step))
      const step = block.fields.mode === 'croissant' ? Math.abs(raw) :
        block.fields.mode === 'decroissant' ? -Math.abs(raw) : raw
      if (!step || !(step > 0 ? from < end : from > end)) return
      simulator.setForCounter(block.id, from)
      stack.push({ blocks: block.children, position: 0,
        repeat: { kind: 'for', block, index: from, end, step, count: 0 } })
    } else {
      if (block.fields.mode !== 'do_while' && simulator.readNumber(block.fields.condition) === 0) return
      stack.push({ blocks: block.children, position: 0,
        repeat: { kind: 'while', block, index: 0, step: 0, end: 0, count: 0 } })
    }
  }
  function advanceRepeat(frame: Frame): boolean {
    const loop = frame.repeat
    if (!loop || ++loop.count > 1000) return false
    if (loop.kind === 'for') {
      loop.index += loop.step
      if (!(loop.step > 0 ? loop.index < loop.end : loop.index > loop.end)) return false
      simulator.setForCounter(loop.block.id, loop.index)
    } else if (simulator.readNumber(loop.block.fields.condition) === 0) return false
    frame.position = 0
    return true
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
      if (frame.position >= frame.blocks.length) {
        if (advanceRepeat(frame)) continue
        leaveFrame(); continue
      }
      const block = frame.blocks[frame.position++]!
      if (block.key === 'if') {
        const chosen = selectBranch(block, frame)
        if (chosen) push(chosen.children)
        continue
      }
      if (block.key === 'else_if' || block.key === 'else') continue
      if (block.key === 'for_loop' || block.key === 'while_loop') { enterRepeat(block); continue }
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
      } else if (block.key === 'for_loop' || block.key === 'while_loop') {
        const raw = Math.trunc(simulator.readNumber(block.fields.step))
        const step = block.fields.mode === 'croissant' ? Math.abs(raw) :
          block.fields.mode === 'decroissant' ? -Math.abs(raw) : raw
        const start = simulator.readNumber(block.fields.start)
        const end = simulator.readNumber(block.fields.end)
        let count = 0
        if (block.key === 'for_loop') {
          if (!step) continue
          for (let i = start; (step > 0 ? i < end : i > end) && count++ < 1000; i += step) {
            simulator.setForCounter(block.id, i)
            if (executeImmediate(block.children, depth + 1)) {
              simulator.clearForCounter(block.id)
              return true
            }
          }
          simulator.clearForCounter(block.id)
        } else if (block.fields.mode === 'do_while') {
          do {
            if (executeImmediate(block.children, depth + 1)) return true
          } while (simulator.readNumber(block.fields.condition) !== 0 && ++count < 1000)
        } else {
          while (simulator.readNumber(block.fields.condition) !== 0 && count++ < 1000) {
            if (executeImmediate(block.children, depth + 1)) return true
          }
        }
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
