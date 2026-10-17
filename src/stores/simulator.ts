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
  const eeprom = ref<number[]>(Array(1024).fill(255))
  const i2cMemory = ref<Record<number, number>>({})
  const irqCounts = ref<Record<number, number>>({ 2: 0, 3: 0 })
  const irqModes = new Map<number, string>()
  const spiLastByte = ref(255)
  const lcdText = ref('')
  const lcdBacklight = ref(true)
  const motorSpeed = ref(0)
  const motorDirection = ref('coast')
  const shiftValue = ref(0)
  const joystickX = ref(512), joystickY = ref(512)
  const encoderPosition = ref(0)
  const encoderDirection = ref(0), encoderIncrement = ref(0)
  const encoderLast = new Map<number, number>()
  const stepperPosition = ref(0), stepperTarget = ref(0), stepperSpeed = ref(200)
  let stepperTickAt = Date.now()
  function tickStepper() {
    const now = Date.now(), delta = Math.max(0, now - stepperTickAt)
    stepperTickAt = now
    const count = Math.min(Math.abs(stepperTarget.value - stepperPosition.value), Math.floor(delta * stepperSpeed.value / 1000))
    stepperPosition.value += Math.sign(stepperTarget.value - stepperPosition.value) * count
  }
  const neoPixels = ref<number[][]>(Array.from({ length: 8 }, () => [0, 0, 0]))
  const neoBrightness = ref(255)
  const neoDisplayed = ref<number[][]>([])
  const machineState = ref(0), machinePrevious = ref(0), machineChanged = ref(true)
  let machineInitialized = false
  function initializeMachine(initial: number) {
    if (!machineInitialized) {
      machineState.value = Math.trunc(initial)
      machinePrevious.value = Math.trunc(initial)
      machineChanged.value = true
      machineInitialized = true
    }
  }
  function transitionMachine(next: number) {
    const value = Math.trunc(next)
    if (machineState.value === value) return
    machinePrevious.value = machineState.value
    machineState.value = value
    machineChanged.value = true
  }
  function selectMachineBranches(block: Block): Block[] {
    initializeMachine(readNumber(block.fields.initial))
    const changed = machineChanged.value
    const active = machineState.value, previous = machinePrevious.value
    machineChanged.value = false
    return block.children.filter(b => b.key === 'state_branch' && (
      b.fields.mode === 'enter' ? changed && readNumber(b.fields.state) === active :
      b.fields.mode === 'exit' ? changed && readNumber(b.fields.state) === previous :
      readNumber(b.fields.state) === active
    ))
  }
  const ultrasonicDistance = ref(0) // Distance simulée (centimètres), définissable pour les tests.
  const debounceStates = new Map<number, { raw: boolean; stable: boolean; changed: number }>()
  const simulatedMicros = (): number => (Date.now() - epoch) * 1000 >>> 0
  function getArray(name: string): number[] | undefined {
    const declared = workspace.blocks.flatMap(function walk(block): typeof workspace.blocks {
      return [block, ...block.children.flatMap(walk)]
    }).find(block => block.key === 'array_data' && block.fields.mode === 'declare' && block.fields.name === name)
    if (!declared) return undefined
    const size = Math.max(1, Math.min(64, Math.trunc(Number(declared.fields.size) || 1)))
    if (!arrays.value[name] || arrays.value[name]!.length !== size) arrays.value[name] = Array(size).fill(0)
    return arrays.value[name]
  }
  const boundedIndex = (index: number, length: number) => Math.max(0, Math.min(length - 1, Math.trunc(index)))
  let epoch = Date.now()
  const simulatedMillis = (): number => (Date.now() - epoch) >>> 0
  function setDigitalInput(pin: number, high: boolean) {
    const previous = digitalInputs.value[pin] ?? false
    digitalInputs.value = { ...digitalInputs.value, [pin]: high }
    // Quadrature input changes count as one quarter step; no mechanical debounce is assumed.
    const active = workspace.blocks.flatMap(function walk(b): Block[] { return [b, ...b.children.flatMap(walk)] })
      .filter(b => b.key === 'rotary_encoder' && b.fields.mode !== 'reset')
    for (const encoder of active) {
      const a = Number(encoder.fields.pinA), b = Number(encoder.fields.pinB)
      if (pin !== a && pin !== b) continue
      const state = (Number(digitalInputs.value[a] ?? false) << 1) | Number(digitalInputs.value[b] ?? false)
      const old = encoderLast.get(a)
      encoderLast.set(a, state)
      if (old === undefined) continue
      const lookup = [0,-1,1,0,1,0,0,-1,-1,0,0,1,0,1,-1,0]
      const delta = lookup[(old << 2) | state] ?? 0
      encoderPosition.value += delta
      encoderDirection.value = Math.sign(delta)
      encoderIncrement.value = delta
    }
    const edge = irqModes.get(pin)
    if (edge && (edge === 'CHANGE' ? previous !== high : edge === 'RISING' ? !previous && high : edge === 'FALLING' ? previous && !high : !high && previous)) {
      irqCounts.value[pin] = (irqCounts.value[pin] ?? 0) + 1
    }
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
    i2cMemory.value = {}
    irqCounts.value = { 2: 0, 3: 0 }
    irqModes.clear()
    spiLastByte.value = 255
    lcdText.value = ''
    lcdBacklight.value = true
    motorSpeed.value = 0
    motorDirection.value = 'coast'
    shiftValue.value = 0
    joystickX.value = 512; joystickY.value = 512
    encoderPosition.value = 0; encoderDirection.value = 0; encoderIncrement.value = 0
    encoderLast.clear()
    stepperPosition.value = 0; stepperTarget.value = 0; stepperSpeed.value = 200; stepperTickAt = Date.now()
    neoPixels.value = Array.from({ length: 8 }, () => [0, 0, 0])
    neoDisplayed.value = []; neoBrightness.value = 255
    machineState.value = 0; machinePrevious.value = 0; machineChanged.value = true
    machineInitialized = false
    debounceStates.clear()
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
        const min = f.mode === 'range' ? Math.trunc(number('min')) : 0
        const max = Math.trunc(number('max'))
        return max > min ? min + Math.floor(Math.random() * (max - min)) : min
      }
      case 'math_function': {
        const a = number('value'), b = number('other')
        switch (f.mode) {
          case 'abs': return Math.abs(a)
          case 'min': return Math.min(a, b)
          case 'max': return Math.max(a, b)
          case 'sqrt': return Math.sqrt(a)
          case 'pow': return Math.pow(a, b)
          case 'round': return Math.round(a)
          default: return 0
        }
      }
      case 'constrain_value': {
        const n = f.mode === 'float' ? number('value') : Math.trunc(number('value'))
        const min = number('min'), max = number('max')
        return Math.min(Math.max(n, min), max)
      }
      case 'array_data': {
        const values = getArray(String(f.name ?? ''))
        return values ? values[boundedIndex(number('index'), values.length)] ?? 0 : 0
      }
      case 'time_micros': return f.mode === 'elapsed' ? (simulatedMicros() - number('from')) >>> 0 : simulatedMicros()
      case 'pulse_measure': return 0 // An unchanging simulated input contains no complete pulse.
      case 'serial_available': return f.mode === 'boolean' ? (serialQueue.value.length > 0 ? 1 : 0) : serialQueue.value.length
      case 'button_debounce': {
        const pin = Math.trunc(number('pin'))
        const activeHigh = f.activeLevel === 'HIGH'
        const input = (digitalInputs.value[pin] ?? false) === activeHigh
        const now = simulatedMillis()
        const before = debounceStates.get(pin)
        if (!before) { debounceStates.set(pin, { raw: input, stable: input, changed: now }); return f.mode === 'state' && input ? 1 : 0 }
        if (input !== before.raw) { before.raw = input; before.changed = now }
        const old = before.stable
        if (((now - before.changed) >>> 0) >= Math.max(1, number('interval'))) before.stable = before.raw
        return f.mode === 'pressed' ? (!old && before.stable ? 1 : 0) :
          f.mode === 'released' ? (old && !before.stable ? 1 : 0) : before.stable ? 1 : 0
      }
      case 'eeprom_memory': {
        const addr = boundedIndex(number('address'), 1024)
        return eeprom.value[addr] ?? 255
      }
      case 'i2c_bus': return i2cMemory.value[Math.trunc(number('address'))] ?? -1
      case 'external_interrupt': return irqCounts.value[Math.trunc(number('pin'))] ?? 0
      case 'ultrasonic_distance': return f.mode === 'mm' ? Math.round(ultrasonicDistance.value * 10) :
        f.mode === 'inches' ? Math.round(ultrasonicDistance.value / 2.54) : Math.round(ultrasonicDistance.value)
      case 'bit_manipulation': {
        const val = number('value') >>> 0
        const index = Math.max(0, Math.min(31, Math.trunc(number('index'))))
        switch (f.mode) {
          case 'read': return (val >>> index) & 1
          case 'set': return (val | (1 << index)) >>> 0
          case 'clear': return (val & ~(1 << index)) >>> 0
          case 'toggle': return (val ^ (1 << index)) >>> 0
          case 'shl': return (val << index) >>> 0
          case 'shr': return val >>> index
          default: return 0
        }
      }
      case 'bitwise_logic': return (f.mode === 'and' ? number('left') & number('right') : number('left') | number('right')) >>> 0
      case 'spi_bus': return spiLastByte.value
      case 'type_converter': {
        const v = number('value')
        switch (f.mode) {
          case 'bool': return v !== 0 ? 1 : 0
          case 'byte': return Math.trunc(v) & 255
          case 'char': return (Math.trunc(v) << 24) >> 24
          case 'int': return (Math.trunc(v) << 16) >> 16
          case 'long': return Math.trunc(v) | 0
          case 'float': case 'double': return v
          default: return 0
        }
      }
      case 'analog_joystick': {
        if (f.mode === 'button') return digitalInputs.value[Math.trunc(number('buttonPin'))] ? 0 : 1
        const x = joystickX.value, y = joystickY.value
        if (f.mode === 'x') return x
        if (f.mode === 'y') return y
        const dx = x - 512, dy = y - 512, dz = number('deadzone')
        if (Math.abs(dx) <= dz && Math.abs(dy) <= dz) return 0
        if (f.mode === 'direction') return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 4)
        return (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360
      }
      case 'rotary_encoder': return f.mode === 'direction' ? encoderDirection.value : f.mode === 'increment' ? encoderIncrement.value : encoderPosition.value
      case 'stepper_motor': return stepperPosition.value !== stepperTarget.value ? 1 : 0
      case 'state_transition': return machineState.value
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
      const result = executeFunctionBody(fn.children.filter(b => b.key !== 'param'))
      return typeof result === 'number' ? result : 0
    } finally {
      popParams()
      evaluatingCalls--
    }
  }
  function executeFunctionBody(blocks: Block[]): number | 'break' | 'continue' | undefined {
    let chainTaken = false
    for (const block of blocks) {
      if (block.key === 'state_machine') {
        for (const branch of selectMachineBranches(block)) {
          const result = executeFunctionBody(branch.children)
          if (result !== undefined) return result
        }
        continue
      }
      if (block.key === 'state_branch') continue
      if (block.key === 'switch_control') {
        const value = readNumber(block.fields.value)
        const choice = block.children.find(b => b.key === 'switch_branch' && b.fields.mode === 'case' && readNumber(b.fields.value) === value)
          ?? block.children.find(b => b.key === 'switch_branch' && b.fields.mode === 'default')
        if (choice) {
          const result = executeFunctionBody(choice.children)
          if (result !== undefined) return result
        }
        continue
      }
      if (block.key === 'loop_control') return block.fields.mode === 'continue' ? 'continue' : 'break'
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
            if (returned === 'break') break
            if (returned !== undefined && returned !== 'continue') { clearForCounter(block.id); return returned }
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
            if (returned === 'break') break
            if (returned !== undefined && returned !== 'continue') return returned
          } while (readNumber(block.fields.condition) !== 0 && ++count < 1000)
        } else {
          while (readNumber(block.fields.condition) !== 0 && count++ < 1000) {
            const returned = executeFunctionBody(block.children)
            if (returned === 'break') break
            if (returned !== undefined && returned !== 'continue') return returned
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
      case 'array_data':
        if (f.mode === 'set') {
          const values = getArray(String(f.name ?? ''))
          if (values) values[boundedIndex(readNumber(f.index), values.length)] = Math.trunc(readNumber(f.value))
        } else if (f.mode === 'declare') getArray(String(f.name ?? ''))
        break
      case 'state_transition':
        if (f.mode === 'set') transitionMachine(readNumber(f.state))
        else if (f.mode === 'reset') {
          const first = workspace.blocks.flatMap(function walk(b): Block[] { return [b, ...b.children.flatMap(walk)] })
            .find(b => b.key === 'state_machine')
          transitionMachine(readNumber(first?.fields.initial))
        }
        break
      case 'rotary_encoder':
        if (f.mode === 'reset') { encoderPosition.value = 0; encoderIncrement.value = 0; encoderDirection.value = 0; encoderLast.clear() }
        break
      case 'stepper_motor':
        if (f.mode === 'speed' || f.mode === 'setup') stepperSpeed.value = Math.max(1, readNumber(f.speed))
        else if (f.mode === 'stop') stepperTarget.value = stepperPosition.value
        else if (f.mode === 'position') stepperTarget.value = Math.trunc(readNumber(f.steps))
        else if (f.mode === 'forward') stepperTarget.value = stepperPosition.value + Math.abs(Math.trunc(readNumber(f.steps)))
        else if (f.mode === 'backward') stepperTarget.value = stepperPosition.value - Math.abs(Math.trunc(readNumber(f.steps)))
        break
      case 'neopixel_strip': {
        const mode = f.mode
        if (mode === 'begin') neoPixels.value = Array.from({ length: Math.max(1, Math.min(32, Math.trunc(readNumber(f.count)))) }, () => [0, 0, 0])
        if (mode === 'brightness') neoBrightness.value = Math.max(0, Math.min(255, readNumber(f.brightness)))
        const rgb = [readNumber(f.red), readNumber(f.green), readNumber(f.blue)].map(x => Math.max(0, Math.min(255, Math.trunc(x))))
        if (mode === 'fill') neoPixels.value = neoPixels.value.map(() => [...rgb])
        if (mode === 'pixel') {
          const index = Math.trunc(readNumber(f.index))
          if (index >= 0 && index < neoPixels.value.length) neoPixels.value[index] = rgb
        }
        if (mode === 'clear') neoPixels.value = neoPixels.value.map(() => [0, 0, 0])
        if (mode === 'rainbow') neoPixels.value = neoPixels.value.map((_, i) => [i * 255 / neoPixels.value.length | 0, 80, 255 - i * 255 / neoPixels.value.length | 0])
        if (['show','clear','rainbow'].includes(String(mode))) neoDisplayed.value = neoPixels.value.map(rgb => rgb.map(c => Math.round(c * neoBrightness.value / 255)))
        break
      }
      case 'external_interrupt': {
        const pin = Math.trunc(readNumber(f.pin))
        if (f.mode === 'attach') irqModes.set(pin, String(f.edge ?? 'RISING'))
        else if (f.mode === 'detach') irqModes.delete(pin)
        break
      }
      case 'spi_bus':
        // No SPI peripheral is emulated: transfer receives 0xFF on a floating MISO line.
        if (f.mode === 'transfer') spiLastByte.value = 255
        break
      case 'lcd_i2c':
        if (f.mode === 'begin' || f.mode === 'clear') lcdText.value = ''
        else if (f.mode === 'print') lcdText.value += String(f.message ?? '')
        else if (f.mode === 'backlight') lcdBacklight.value = f.state !== 'off'
        break
      case 'dc_motor': {
        if (f.mode === 'speed') motorSpeed.value = Math.max(0, Math.min(255, readNumber(f.speed)))
        else if (f.mode === 'coast' || f.mode === 'brake') {
          motorDirection.value = String(f.mode)
          motorSpeed.value = 0
        } else {
          motorDirection.value = String(f.mode)
          motorSpeed.value = Math.max(0, Math.min(255, readNumber(f.speed)))
        }
        break
      }
      case 'shift_register': {
        const n = Math.max(0, Math.min(7, Math.trunc(readNumber(f.index))))
        if (f.mode === 'write') shiftValue.value = readNumber(f.value) & 255
        else if (f.mode === 'reset') shiftValue.value = 0
        else if (f.mode === 'set') shiftValue.value |= 1 << n
        else shiftValue.value &= ~(1 << n)
        break
      }
      case 'eeprom_memory':
        if (f.mode !== 'read') eeprom.value[boundedIndex(readNumber(f.address), 1024)] = Math.trunc(readNumber(f.value)) & 255
        break
      case 'i2c_bus':
        if (f.mode === 'write') i2cMemory.value[Math.trunc(readNumber(f.address))] = Math.trunc(readNumber(f.value)) & 255
        break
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
  return { initializeMachine, transitionMachine, selectMachineBranches,
    joystickX, joystickY, encoderPosition, encoderDirection, encoderIncrement,
    stepperPosition, stepperTarget, stepperSpeed, tickStepper, neoPixels, neoDisplayed, neoBrightness,
    machineState, machinePrevious, machineChanged,
    executeValueCall, readBuiltin, simulatedMillis, simulatedMicros, digitalInputs, setDigitalInput,
    arrays, eeprom, i2cMemory, irqCounts, irqModes, spiLastByte, lcdText, lcdBacklight,
    motorSpeed, motorDirection, shiftValue, ultrasonicDistance,
    serialInput, serialQueue, sendSerial, buzzerFrequency, buzzerPin, forCounters,
    setForCounter, clearForCounter, running, potValue, led13, led9, servoAngle, servoMoved, matrixName, matrix, serialLines, variables, constants, pushParams, popParams, reset, appendSerial, clearSerial, readValue, readNumber, matchesCondition, execute }
})
