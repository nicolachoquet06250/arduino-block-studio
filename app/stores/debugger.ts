import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export interface DebugEvent { id: number; at: number; text: string; blockId: string | null }
export interface DebugController {
  startDebug(): void
  pause(): void
  resume(): void
  step(): void
  stop(): void
}
export const useDebuggerStore = defineStore('debugger', () => {
  const enabled = ref(false)
  const paused = ref(false)
  const currentBlockId = ref<string | null>(null)
  const breakpointIds = ref<string[]>([])
  const events = ref<DebugEvent[]>([])
  const canResume = computed(() => enabled.value && paused.value)
  let controller: DebugController | null = null
  let id = 0
  let skipBreakpoint: string | null = null

  function connect(value: DebugController | null) { controller = value }
  function trace(text: string, blockId: string | null = null) {
    events.value.push({ id: ++id, at: Date.now(), text, blockId })
    if (events.value.length > 150) events.value.shift()
  }
  function toggleBreakpoint(blockId: string) {
    breakpointIds.value = breakpointIds.value.includes(blockId)
      ? breakpointIds.value.filter(item => item !== blockId) : [...breakpointIds.value, blockId]
  }
  function begin() {
    enabled.value = true; paused.value = true; currentBlockId.value = null
    skipBreakpoint = null; events.value = []
    trace('Débogage initialisé.')
  }
  function hit(blockId: string, label: string): boolean {
    currentBlockId.value = blockId
    if (!enabled.value) return false
    if (skipBreakpoint === blockId) { skipBreakpoint = null; return false }
    if (breakpointIds.value.includes(blockId) && !paused.value) {
      paused.value = true
      trace('Point d’arrêt : ' + label, blockId)
      return true
    }
    return false
  }
  function track(blockId: string, label: string) {
    currentBlockId.value = blockId
    if (enabled.value) trace('Exécution : ' + label, blockId)
  }
  function requestStart() { controller?.startDebug() }
  function requestPause() { controller?.pause() }
  function requestResume() {
    if (currentBlockId.value) skipBreakpoint = currentBlockId.value
    controller?.resume()
  }
  function requestStep() {
    if (currentBlockId.value) skipBreakpoint = currentBlockId.value
    controller?.step()
  }
  function requestStop() { controller?.stop() }
  function finish() { enabled.value = false; paused.value = false; currentBlockId.value = null; skipBreakpoint = null }
  return {
    enabled, paused, currentBlockId, breakpointIds, events, canResume,
    connect, trace, toggleBreakpoint, begin, hit, track, finish,
    requestStart, requestPause, requestResume, requestStep, requestStop,
  }
})
