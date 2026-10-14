import { onScopeDispose, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'
import type { Block } from '@/types/blocks'

export function useSimulationClock() {
  const workspace = useWorkspaceStore()
  const simulator = useSimulatorStore()
  const { running } = storeToRefs(simulator)
  let timer: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  let cursor = 0
  let instructions: Block[] = []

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
  function next() {
    if (!running.value || disposed) return
    if (instructions.length === 0) { schedule(100); return }
    const block = instructions[cursor]
    cursor = (cursor + 1) % instructions.length
    if (!block) return
    if (block.key === 'delay') {
      schedule(Math.max(0, Math.min(60000, Number(block.fields.ms) || 0)))
      return
    }
    simulator.execute(block)
    schedule(250)
  }
  function start() {
    stop()
    const setup = workspace.blocks.filter(b => b.key === 'setup').flatMap(b => b.children)
    const loops = workspace.blocks.filter(b => b.key === 'loop').flatMap(b => b.children)
    const implicit = workspace.blocks.filter(b => b.key !== 'setup' && b.key !== 'loop')
    const flatten = (list: Block[]): Block[] => list.flatMap(b => [b, ...flatten(b.children)])
    for (const block of flatten(setup)) simulator.execute(block)
    instructions = flatten([...loops, ...implicit])
    cursor = 0
    running.value = true
    simulator.appendSerial('[Démarrage de la simulation...]')
    schedule(0)
  }
  function toggle() { if (running.value) stop(); else start() }
  // The simulator is scoped to the component lifetime, not a global setInterval.
  watch(() => workspace.blocks, () => { if (running.value) start() }, { deep: true })
  onScopeDispose(() => { disposed = true; if (timer !== undefined) clearTimeout(timer); simulator.running = false })
  return { start, stop, toggle }
}
