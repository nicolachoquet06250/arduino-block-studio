import { ref } from 'vue'
import { defineStore } from 'pinia'
import { matrixPatterns, normalizeGrid } from '@/data/matrixPatterns'
import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '@/types/blocks'
import { evaluateOperation } from '@/services/operations'
import { useWorkspaceStore } from '@/stores/workspace'
import type { Block, FieldValue, FieldFunctionCall, FieldBuiltin } from '@/types/blocks'

export const useSimulatorStore = defineStore('simulator', () => {
  const workspace = useWorkspaceStore()
  const running = ref(false)
  let evaluatingCalls = 0
  const potValue = ref(512)
  const digitalInputs = ref<Record<number, boolean>>({ 2: false, 3: false })
  const serialInput = ref('')
  const serialQueue = ref<number[]>([])
  const buzzerFrequency = ref(0)
  const buzzerPin = ref(8)
  const forCounters = ref<Record<string, number>>({})
  const arrays = ref<Record<string, number[]>>({})
  // Virtual EEPROM is nonvolatile across simulation resets, like the physical peripheral.
  const eepromBytes = ref<number[]>(Array(1024).fill(255))
  const i2cBuffers = ref<Record<number, number[]>>({})
  const i2cReadQueue = ref<number[]>([])
  const buttonStates: Record<string, {raw: boolean; stable: boolean; changed: number}> = {}
  let epoch = Date.now()
  const simulatedMillis = (): number => (Date.now() - epoch) >>> 0
  const simulatedMicros = (): number => (Math.max(0, Date.now() - epoch) * 1000) >>> 0
  function setDigitalInput(pin: number, high: boolean) {
    digitalInputs.value = { ...digitalInputs.value, [pin]: high }
  }
  function sendSerial() {
    serialQueue.value.push(...Array.from(serialInput.value).map(char => char.charCodeAt(0) & 255))
    serialInput.value = ''
  }
  function setForCounter(id: string, value: number) { forCounters.value[id] = value }
  function clearForCounter(id: string) { delete forCounters.value[id] }

  const led13 = ref(false)
  const led9 = ref(0)
  const servoAngle = ref(0)
  const servoMoved = ref(false)
  const matrixName = ref('Éteinte')
  const matrix = ref<number[]>(Array(64).fill(0))
  const serialLines = ref<string[]>(['[Console Série connectée]'])
  const variables = ref<Record<string, number>>({})
  const constants = ref<Record<string, number>>({})
  const paramScopes: Record<string, number>[] = []
  function pushParams(values: Record<string, number>) { paramScopes.push(values) }
  function popParams() { paramScopes.pop() }
  function reset() {
    epoch = Date.now()
    serialQueue.value = []
    forCounters.value = {}
    arrays.value = {}
    i2cReadQueue.value = []
    i2cBuffers.value = {}
    for (const pin of Object.keys(buttonStates)) delete buttonStates[pin]
    buzzerFrequency.value = 0
    led13.value = false
    led9.value = 0
    servoAngle.value = 0
    servoMoved.value = false
    matrix.value = Array(64).fill(0)
    matrixName.value = 'Éteinte'
    variables.value = {}
    constants.value = {}
    paramScopes.length = 0
  }
  function readValue(value: FieldValue | undefined, depth = 0): string | number {
    if (depth > 8) return 0
    if (isFieldParameterReference(value)) return paramScopes.at(-1)?.[value.parameterId] ?? 0
    if (isFieldFunctionCall(value)) return executeValueCall(value)
    if (isFieldBuiltin(value)) return readBuiltin(value, depth + 1)
    if (isFieldReference(value)) {
      return value.symbol === 'variable' ? (variables.value[value.name] ?? 0) : (constants.value[value.name] ?? 0)
    }
    if (isFieldOperation(value)) {
      return evaluateOperation(value, (operand, nextDepth) => {
        const number = Number(readValue(operand, nextDepth))
        return Number.isFinite(number) ? number : 0
      }, depth)
    }
    return Array.isArray(value) ? 0 : value ?? 0
  }
  function readBuiltin(value: FieldBuiltin, depth = 0): number {
    if (depth > 8) return 0
    const f = value.args
    const number = (name: string) => readNumber(f[name])
    switch (value.key) {
      case 'analog_read': return f.pin === 'A0' ? potValue.value : 0
      case 'digital_read': {
        const pin = Number(f.pin ?? 2)
        const state = pin === 13 ? led13.value : pin === 9 ? led9.value > 0 : digitalInputs.value[pin] ?? false
        return (f.mode === 'inverse' ? !state : state) ? 1 : 0
      }
      case 'op_compare': {
        const a = number('left'), b = number('right')
        switch (f.operator) {
          case '==': return a === b ? 1 : 0
          case '!=': return a !== b ? 1 : 0
          case '>': return a > b ? 1 : 0
          case '>=': return a >= b ? 1 : 0
          case '<': return a < b ? 1 : 0
          case '<=': return a <= b ? 1 : 0
          default: return 0
        }
      }
      case 'op_logic': {
        const left = number('left') !== 0
        if (f.mode === 'not') return left ? 0 : 1
        if (f.mode === 'and') return left && number('right') !== 0 ? 1 : 0
        return left || number('right') !== 0 ? 1 : 0
      }
      case 'op_map': {
        const min = number('inMin'), max = number('inMax')
        if (min === max) return number('outMin')
        const result = (number('value') - min) * (number('outMax') - number('outMin')) / (max - min) + number('outMin')
        return f.mode === 'long' ? Math.trunc(result) : result
      }
      case 'time_millis': return f.mode === 'elapsed' ? (simulatedMillis() - number('from')) >>> 0 : simulatedMillis()
      case 'serial_read': return f.mode === 'read' ? (serialQueue.value.shift() ?? -1) : serialQueue.value.length > 0 ? 1 : 0
      case 'random_number': {
        const min = f.mode === 'interval' ? Math.trunc(number('min')) : 0
        const max = Math.trunc(number('max'))
        return min < max ? Math.floor(Math.random() * (max - min)) + min : min
      }
      case 'math_function': {
        const a = number('value'), b = number('other')
        switch (f.mode) {
          case 'min': return Math.min(a, b)
          case 'max': return Math.max(a, b)
          case 'sqrt': return a < 0 ? 0 : Math.sqrt(a)
          case 'pow': return Number.isFinite(Math.pow(a, b)) ? Math.pow(a, b) : 0
          case 'round': return Math.round(a)
          default: return Math.abs(a)
        }
      }
      case 'constrain_value': return Math.min(Math.max(number('value'), number('min')), number('max'))
      case 'array': {
        const items = arrays.value[String(f.name ?? 'valeurs')] ?? []
        const index = Math.trunc(number('index'))
        return index >= 0 && index < items.length ? items[index]! : 0
      }
      case 'time_micros': return f.mode === 'elapsed' ? (simulatedMicros() - number('from')) >>> 0 : simulatedMicros()
      // Simulation has no physical pulse edges or interrupt sampling; timeout is represented as 0.
      case 'pulse_in': return 0
      case 'serial_available': return serialQueue.value.length
      case 'button_debounce': {
        const pin = Math.trunc(number('pin'))
        const active = (f.active === 'LOW' ? 0 : 1)
        const raw = (pin === 13 ? Number(led13.value) : pin === 9 ? Number(led9.value > 0) :
          Number(digitalInputs.value[pin] ?? false)) === active
        const now = simulatedMillis()
        const key = String(pin)
        const state = buttonStates[key]
        if (!state) {
          buttonStates[key] = {raw, stable: raw, changed: now}
          return f.mode === 'pressed' && raw ? 1 : 0
        }
        if (raw !== state.raw) { state.raw = raw; state.changed = now }
        let pressed = false, released = false
        if (raw !== state.stable && now - state.changed >= number('debounce')) {
          pressed = raw; released = !raw; state.stable = raw
        }
        return (f.mode === 'just_pressed' ? pressed : f.mode === 'just_released' ? released : state.stable) ? 1 : 0
      }
      case 'eeprom': return eepromBytes.value[Math.max(0, Math.min(1023, Math.trunc(number('address'))))] ?? 255
      case 'i2c': return i2cReadQueue.value.shift() ?? -1
      case 'for_counter': return forCounters.value[String(f.loopId ?? '')] ?? 0
    }
  }
  function executeValueCall(call: FieldFunctionCall): number {
    if (evaluatingCalls >= 16) return 0
    const fn = workspace.functions.find(f => f.id === call.functionId)
    if (!fn) return 0
    const args: Record<string, number> = {}
    // Evaluate arguments in the caller scope before pushing the callee parameters.
    for (const p of workspace.functionParameters(fn.id)) {
      args[p.id] = readNumber(call.args[`arg_${p.id}`] ?? 0)
    }
    evaluatingCalls++
    pushParams(args)
    try {
      return executeFunctionBody(fn.children.filter(b => b.key !== 'param')) ?? 0
    } finally {
      popParams()
      evaluatingCalls--
    }
  }
  function executeFunctionBody(blocks: Block[]): number | undefined {
    let chainTaken = false
    for (const block of blocks) {
      if (block.key === 'if') {
        chainTaken = matchesCondition(block)
        if (chainTaken) {
          const result = executeFunctionBody(block.children)
          if (result !== undefined) return result
        }
        continue
      }
      if (block.key === 'else_if') {
        if (!chainTaken) {
          chainTaken = matchesCondition(block)
          if (chainTaken) {
            const result = executeFunctionBody(block.children)
            if (result !== undefined) return result
          }
        }
        continue
      }
      if (block.key === 'else') {
        if (!chainTaken) {
          const result = executeFunctionBody(block.children)
          if (result !== undefined) return result
        }
        chainTaken = false
        continue
      }
      chainTaken = false
      if (block.key === 'for_loop') {
        const from = readNumber(block.fields.start), end = readNumber(block.fields.end)
        const raw = readNumber(block.fields.step)
        const mode = block.fields.mode
        const step = mode === 'croissant' ? Math.abs(Math.trunc(raw)) :
          mode === 'decroissant' ? -Math.abs(Math.trunc(raw)) : Math.trunc(raw)
        if (step !== 0) {
          let count = 0
          for (let i = from; (step > 0 ? i < end : i > end) && count++ < 1000; i += step) {
            setForCounter(block.id, i)
            const returned = executeFunctionBody(block.children)
            if (returned !== undefined) { clearForCounter(block.id); return returned }
          }
        }
        clearForCounter(block.id)
        continue
      }
      if (block.key === 'while_loop') {
        let count = 0
        if (block.fields.mode === 'do_while') {
          do {
            const returned = executeFunctionBody(block.children)
            if (returned !== undefined) return returned
          } while (readNumber(block.fields.condition) !== 0 && ++count < 1000)
        } else {
          while (readNumber(block.fields.condition) !== 0 && count++ < 1000) {
            const returned = executeFunctionBody(block.children)
            if (returned !== undefined) return returned
          }
        }
        continue
      }
      if (block.key === 'function_return') return readNumber(block.fields.value)
      if (block.key === 'function_call') {
        const args = Object.fromEntries(Object.entries(block.fields).filter(([k]) => k.startsWith('arg_')))
        executeValueCall({kind:'function', functionId:String(block.fields.functionId ?? ''), args})
      } else if (block.key === 'setup' || block.key === 'loop') {
        const result = executeFunctionBody(block.children)
        if (result !== undefined) return result
      } else if (block.key !== 'param' && block.key !== 'function_def') {
        execute(block)
      }
    }
    return undefined
  }
  function readNumber(value: FieldValue | undefined): number {
    const n = Number(readValue(value))
    return Number.isFinite(n) ? n : 0
  }
  function matchesCondition(block: Block): boolean {
    const left = readNumber(block.fields.left)
    const right = readNumber(block.fields.right)
    switch (block.fields.operator) {
      case '==': return left === right
      case '!=': return left !== right
      case '>': return left > right
      case '>=': return left >= right
      case '<': return left < right
      case '<=': return left <= right
      default: return false
    }
  }
  function appendSerial(text: string) {
    serialLines.value.push(text)
    if (serialLines.value.length > 250) serialLines.value.shift()
  }
  function clearSerial() { serialLines.value = [] }
  function execute(block: Block) {
    const f = block.fields
    switch (block.key) {
      case 'array': {
        const name = String(f.name ?? 'valeurs')
        if (f.mode === 'declare') arrays.value[name] = Array(Math.max(1, Math.min(64, Math.trunc(readNumber(f.size))))).fill(readNumber(f.value))
        if (f.mode === 'write') {
          const index = Math.trunc(readNumber(f.index))
          const existing = arrays.value[name] ?? Array(8).fill(0)
          if (index >= 0 && index < existing.length) {
            existing[index] = readNumber(f.value)
            arrays.value[name] = [...existing]
          }
        }
        break
      }
      case 'eeprom': {
        if (f.mode === 'read') break
        const address = Math.max(0, Math.min(1023, Math.trunc(readNumber(f.address))))
        const data = Math.max(0, Math.min(255, Math.trunc(readNumber(f.value))))
        if (f.mode !== 'update' || eepromBytes.value[address] !== data) eepromBytes.value[address] = data
        break
      }
      case 'i2c': {
        const address = Math.max(0, Math.min(127, Math.trunc(readNumber(f.address))))
        if (f.mode === 'write') {
          i2cBuffers.value[address] = [...(i2cBuffers.value[address] ?? []), Math.trunc(readNumber(f.value)) & 255]
          appendSerial('[I²C simulé : octet envoyé vers ' + address + ']')
        } else if (f.mode === 'request') {
          i2cReadQueue.value = (i2cBuffers.value[address] ?? []).slice(0, Math.max(1, Math.min(32, readNumber(f.quantity))))
          appendSerial('[I²C simulé : réponse virtuelle (aucun capteur physique)]')
        }
        break
      }
      case 'variable':
        if (f.mode === 'init' || f.mode === 'assign') variables.value[String(f.name ?? '')] = readNumber(f.value)
        break
      case 'constant':
        if (f.mode === 'init' && !(String(f.name ?? '') in constants.value)) constants.value[String(f.name ?? '')] = readNumber(f.value)
        break
      case 'digital_write':
        if (readNumber(f.pin) === 13) led13.value = readValue(f.state) === 'HIGH' || readNumber(f.state) === 1
        if (readNumber(f.pin) === 9) led9.value = readValue(f.state) === 'HIGH' || readNumber(f.state) === 1 ? 255 : 0
        break
      case 'analog_write':
        if (readNumber(f.pin) === 9) led9.value = Math.max(0, Math.min(255, readNumber(f.val)))
        break
      case 'serial_print':
        appendSerial(isFieldReference(f.msg) || isFieldOperation(f.msg) || isFieldParameterReference(f.msg) || isFieldFunctionCall(f.msg) || isFieldBuiltin(f.msg) ? String(readValue(f.msg)) : String(f.msg ?? '').replaceAll('{A0}', String(potValue.value)))
        break
      case 'servo_write':
        servoMoved.value = true
        servoAngle.value = Math.max(0, Math.min(180, readNumber(f.angle)))
        break
      case 'matrix_draw': {
        const patterns = Object.keys(matrixPatterns)
        const index = Math.max(0, Math.min(patterns.length - 1, Math.trunc(readNumber(f.pattern))))
        matrixName.value = isFieldReference(f.pattern) || isFieldOperation(f.pattern) || isFieldParameterReference(f.pattern) || isFieldFunctionCall(f.pattern) || isFieldBuiltin(f.pattern) ? (patterns[index] ?? 'Vide') : String(f.pattern ?? 'Vide')
        matrix.value = [...(matrixPatterns[matrixName.value] ?? matrixPatterns.Vide!)]
        break
      }
      case 'buzzer':
        buzzerPin.value = readNumber(f.pin)
        buzzerFrequency.value = f.mode === 'stop' ? 0 : Math.max(0, readNumber(f.frequency))
        break
      case 'matrix_custom':
        matrixName.value = String(f.name ?? 'MonMotif')
        matrix.value = normalizeGrid(f.grid)
        break
    }
  }
  return { executeValueCall, readBuiltin, simulatedMillis, simulatedMicros, arrays, eepromBytes, i2cReadQueue, digitalInputs, setDigitalInput,
    serialInput, serialQueue, sendSerial, buzzerFrequency, buzzerPin, forCounters,
    setForCounter, clearForCounter, running, potValue, led13, led9, servoAngle, servoMoved, matrixName, matrix, serialLines, variables, constants, pushParams, popParams, reset, appendSerial, clearSerial, readValue, readNumber, matchesCondition, execute }
})
