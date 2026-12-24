import { activeProgram } from '~/services/activeProgram'
import { lcdAdvancedHelpers, emitLcdBlock } from '~/services/lcdAdvanced'
import { libraryHeaders, type ArduinoLibraryId } from '~/services/arduinoLibraries'
import { matrixPatterns, normalizeGrid } from '#shared/data/matrixPatterns'
import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '#shared/types/blocks'
import { referencesIn } from '~/services/operations'
import { parameterTypes } from '#shared/types/blocks'
import { isValidCppParameterName } from '~/services/parameterIdentifiers'
import { normalizeValueType } from '~/services/valueTypes'
import type { Block, FieldValue, FunctionParameter, FieldFunctionCall, FieldBuiltin } from '#shared/types/blocks'

export function sanitizeIdentifier(value: string): string {
  const clean = (value || 'MonMotif').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_]/g, '_')
  return /^[A-Za-z_]/.test(clean) ? clean : `image_${clean}`
}
function pin(value: unknown): number { return Math.max(0, Math.min(99, Number(value) || 0)) }
function integer(value: unknown, min: number, max: number): number {
  const v = Number(value)
  return Number.isFinite(v) ? Math.max(min, Math.min(max, Math.trunc(v))) : min
}
function asRows(pattern: number[]): string[] {
  const grid = normalizeGrid(pattern)
  return Array.from({ length: 8 }, (_, row) => `  B${grid.slice(row * 8, row * 8 + 8).join('')}`)
}
function escapeCppString(value: unknown): string {
  return String(value ?? '').replaceAll('\\', '\\\\').replaceAll('"', '\\"').replaceAll('\r', '\\r').replaceAll('\n', '\\n')
}
function serialExpression(value: unknown): string {
  const message = String(value ?? '')
  if (!message.includes('{A0}')) return `"${escapeCppString(message)}"`
  const fragments = message.split('{A0}')
  return fragments.map((frag, index) => `${index ? ' + String(analogRead(A0)) + ' : ''}String("${escapeCppString(frag)}")`).join('')
}
function flatten(blocks: Block[]): Block[] { return blocks.flatMap(block => [block, ...flatten(block.children)]) }
function symbolName(kind: 'variable' | 'constant', name: string): string {
  return `ab_${kind === 'variable' ? 'var' : 'const'}_${sanitizeIdentifier(name)}`
}
function valueExpression(
  value: FieldValue | undefined, depth = 0, parameterNames?: ReadonlyMap<string, string>,
  renderCall?: (call: FieldFunctionCall, depth: number) => string,
  renderBuiltin?: (builtin: FieldBuiltin, depth: number) => string,
): string {
  if (depth > 8) return '0'
  if (isFieldReference(value)) return symbolName(value.symbol, value.name)
  if (isFieldParameterReference(value)) return parameterNames?.get(value.parameterId) ?? '0'
  if (isFieldFunctionCall(value)) return renderCall?.(value, depth + 1) ?? '0'
  if (isFieldBuiltin(value)) return renderBuiltin?.(value, depth + 1) ?? '0'
  if (isFieldOperation(value)) {
    const a = valueExpression(value.left, depth + 1, parameterNames, renderCall, renderBuiltin)
    const b = valueExpression(value.right, depth + 1, parameterNames, renderCall, renderBuiltin)
    if (value.operator === '/') return `((${b}) == 0 ? 0 : ((float)(${a}) / (${b})))`
    if (value.operator === '%') return `((long)(${b}) == 0 ? 0 : ((long)(${a}) % (long)(${b})))`
    return `((${a}) ${value.operator} (${b}))`
  }
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '0'
  return String(value ?? '0')
}
function numericExpression(
  value: FieldValue | undefined, min: number, max: number, parameterNames: ReadonlyMap<string,string>,
  renderCall: (call: FieldFunctionCall, depth: number) => string,
  renderBuiltin: (builtin: FieldBuiltin, depth: number) => string,
): string {
  return isFieldReference(value) || isFieldOperation(value) || isFieldParameterReference(value) || isFieldFunctionCall(value) || isFieldBuiltin(value)
    ? `constrain(${valueExpression(value, 0, parameterNames, renderCall, renderBuiltin)}, ${min}, ${max})` : String(integer(value, min, max))
}
function pinExpression(value: FieldValue | undefined, parameterNames: ReadonlyMap<string,string>,
  renderCall: (call: FieldFunctionCall, depth: number) => string,
  renderBuiltin: (builtin: FieldBuiltin, depth: number) => string): string {
  return isFieldReference(value) || isFieldOperation(value) || isFieldParameterReference(value) || isFieldFunctionCall(value) || isFieldBuiltin(value)
    ? valueExpression(value, 0, parameterNames, renderCall, renderBuiltin) : String(pin(value))
}
function typeOfSymbol(value: FieldValue | undefined): string {
  return normalizeValueType(value)
}

/** Pure generator: creates a complete Arduino sketch from ordered statement and expression blocks. */
export function generateArduinoCode(program: Block[], traceBlocks = false, libraries: readonly ArduinoLibraryId[] = []): string {
  const blocks = activeProgram(program)
  const all = flatten(blocks)
  const functions = blocks.filter(block => block.key === 'function_def')
  const getFn = (id: string): Block | undefined => functions.find(fn => fn.id === id)
  const fnName = (fn: Block): string => `ab_fn_${sanitizeIdentifier(String(fn.fields.name ?? 'fonction'))}`
  const fnParams = (fn: Block): Block[] => fn.children.filter(p => p.key === 'param' && p.fields.usage !== 'use')
  const paramType = (p: Block): string => parameterTypes.includes(p.fields.dataType as FunctionParameter['dataType'])
    ? String(p.fields.dataType) : 'int'
  const paramName = (p: Block): string => {
    const name = String(p.fields.name ?? '')
    return isValidCppParameterName(name) ? name : `param_${sanitizeIdentifier(p.id)}`
  }
  const parameterNames = new Map<string, string>(
    functions.flatMap(fn => fnParams(fn).map(p => [p.id, paramName(p)] as const)),
  )
  const counter = (id: string): string => `ab_i_${sanitizeIdentifier(id)}`
  function renderBuiltin(builtin: FieldBuiltin, depth: number): string {
    if (depth > 8) return '0'
    const f = builtin.args
    const expr = (name: string) => valueExpression(f[name], depth + 1, parameterNames, renderCall, renderBuiltin)
    switch (builtin.key) {
      case 'analog_read': return `analogRead(${String(f.pin ?? 'A0')})`
      case 'digital_read': return `(digitalRead(${integer(f.pin, 0, 13)}) == ${f.mode === 'inverse' ? 'LOW' : 'HIGH'})`
      case 'op_compare': {
        const op = String(f.operator)
        return `(${expr('left')} ${['==','!=','>','>=','<','<='].includes(op) ? op : '=='} ${expr('right')})`
      }
      case 'op_logic':
        return f.mode === 'not' ? `(!(${expr('left')}))` :
          `((${expr('left')}) ${f.mode === 'or' ? '||' : '&&'} (${expr('right')}))`
      case 'op_map': {
        const args = ['value','inMin','inMax','outMin','outMax'].map(expr).join(', ')
        return f.mode === 'float' ? `ab_mapFloat(${args})` :
          f.mode === 'double' ? `ab_mapDouble(${args})` : `map(${args})`
      }
      case 'time_millis':
        return f.mode === 'elapsed' ? `(millis() - (unsigned long)(${expr('from')}))` : 'millis()'
      case 'serial_read': return f.mode === 'read' ? 'Serial.read()' : '(Serial.available() > 0)'
      case 'random_number': return f.mode === 'range' ? `random((long)(${expr('min')}), (long)(${expr('max')}))` : `random((long)(${expr('max')}))`
      case 'math_function': {
        const a = `(float)(${expr('value')})`
        const b = `(float)(${expr('other')})`
        switch (f.mode) {
          case 'abs': return `fabsf(${a})`
          case 'min': return `fminf(${a}, ${b})`
          case 'max': return `fmaxf(${a}, ${b})`
          case 'sqrt': return `sqrtf(${a})`
          case 'pow': return `powf(${a}, ${b})`
          case 'round': return `roundf(${a})`
          default: return '0.0f'
        }
      }
      case 'constrain_value': return f.mode === 'float'
        ? `constrain((float)(${expr('value')}), (float)(${expr('min')}), (float)(${expr('max')}))`
        : `constrain((long)(${expr('value')}), (long)(${expr('min')}), (long)(${expr('max')}))`
      case 'array_data': {
        const name = String(f.name ?? '')
        return arraySizes.has(name) ? `${arraySymbol(name)}[${arrayIndex(name, expr('index'))}]` : '0'
      }
      case 'time_micros': return f.mode === 'elapsed' ? `(micros() - (unsigned long)(${expr('from')}))` : 'micros()'
      case 'pulse_measure': return `pulseIn(${integer(f.pin, 0, 13)}, ${f.mode === 'LOW' ? 'LOW' : 'HIGH'}, (unsigned long)(${expr('timeout')}))`
      case 'serial_available': return f.mode === 'boolean' ? '(Serial.available() > 0)' : 'Serial.available()'
      case 'button_debounce': return `ab_debounce(${integer(f.pin, 0, 13)}, ${f.activeLevel === 'HIGH' ? 'true' : 'false'}, (unsigned long)(${expr('interval')}), ${debounceMode(f.mode)})`
      case 'eeprom_memory': return `EEPROM.read(constrain((int)(${expr('address')}), 0, 1023))`
      case 'i2c_bus': return `ab_i2cRead((uint8_t)(constrain((int)(${expr('address')}), 1, 127)))`
      case 'external_interrupt': return `ab_irqRead(${integer(f.pin, 2, 3)})`
      case 'ultrasonic_distance': return `ab_ultrasonic(${pin(f.trig)}, ${pin(f.echo)}, (unsigned long)(${expr('timeout')}), ${f.mode === 'mm' ? 1 : f.mode === 'inches' ? 2 : 0})`
      case 'bit_manipulation': {
        const v = `((unsigned long)(${expr('value')}))`
        const i = `constrain((long)(${expr('index')}), 0L, 31L)`
        switch (f.mode) {
          case 'read': return `((${v} >> ${i}) & 1UL)`
          case 'set': return `(${v} | (1UL << ${i}))`
          case 'clear': return `(${v} & ~(1UL << ${i}))`
          case 'toggle': return `(${v} ^ (1UL << ${i}))`
          case 'shl': return `(${v} << ${i})`
          case 'shr': return `(${v} >> ${i})`
          default: return '0UL'
        }
      }
      case 'bitwise_logic': return `(((unsigned long)(${expr('left')})) ${f.mode === 'and' ? '&' : '|'} ((unsigned long)(${expr('right')})))`
      case 'spi_bus': return `ab_spiTransfer((uint8_t)(${expr('value')}))`
      case 'type_converter': {
        const target = ['int','long','float','double','bool','char','byte'].includes(String(f.mode)) ? f.mode : 'int'
        return `(static_cast<${target}>(${expr('value')}))`
      }
      case 'analog_joystick':
        return `ab_joystick(${f.mode === 'y' ? 1 : f.mode === 'direction' ? 2 : f.mode === 'button' ? 3 : f.mode === 'angle' ? 4 : 0}, ${String(f.xPin ?? 'A0')}, ${String(f.yPin ?? 'A1')}, ${pin(f.buttonPin)}, ${expr('deadzone')})`
      case 'rotary_encoder': return `ab_encoder(${pin(f.pinA)}, ${pin(f.pinB)}, ${f.mode === 'direction' ? 1 : f.mode === 'increment' ? 2 : 0})`
      case 'stepper_motor': return 'ab_stepperBusy()'
      case 'lcd_menu': return 'ab_lcdMenuIndex'
      case 'lcd_page': return 'ab_lcdPageIndex'
      case 'state_transition': return 'ab_stateCurrent'
      case 'for_counter': return counter(String(f.loopId ?? ''))
    }
  }
  function renderCall(call: FieldFunctionCall, depth: number): string {
    const fn = getFn(call.functionId)
    if (!fn || depth > 8) return '0'
    const args = fnParams(fn).map(p =>
      valueExpression(call.args[`arg_${p.id}`] ?? 0, depth + 1, parameterNames, renderCall, renderBuiltin))
    return `${fnName(fn)}(${args.join(', ')})`
  }
  const expression = (value: FieldValue | undefined): string =>
    valueExpression(value, 0, parameterNames, renderCall, renderBuiltin)
  const numberExpression = (value: FieldValue | undefined, min: number, max: number): string =>
    numericExpression(value, min, max, parameterNames, renderCall, renderBuiltin)
  const pinValue = (value: FieldValue | undefined): string => pinExpression(value, parameterNames, renderCall, renderBuiltin)
  const fnSignature = (fn: Block): string => `${normalizeValueType(fn.fields.returnType, 'float')} ${fnName(fn)}(${fnParams(fn).map(p => `${paramType(p)} ${paramName(p)}`).join(', ')})`
  const staticServos = [...new Set(all.filter(b => b.key === 'servo_write' && !(isFieldReference(b.fields.pin) || isFieldParameterReference(b.fields.pin) || isFieldFunctionCall(b.fields.pin) || isFieldBuiltin(b.fields.pin)) && !isFieldOperation(b.fields.pin)).map(b => pin(b.fields.pin)))].sort((a,b) => a-b)
  const dynamicServos = all.filter(b => b.key === 'servo_write' && ((isFieldReference(b.fields.pin) || isFieldParameterReference(b.fields.pin) || isFieldFunctionCall(b.fields.pin) || isFieldBuiltin(b.fields.pin)) || isFieldOperation(b.fields.pin)))
  const hasServo = staticServos.length > 0 || dynamicServos.length > 0
  const hasMatrix = all.some(b => b.key === 'matrix_draw' || b.key === 'matrix_custom')
  const hasEEPROM = all.some(b => b.key === 'eeprom_memory' || Object.values(b.fields).some(v => hasBuiltin('eeprom_memory', v)))
  const hasWire = all.some(b => b.key === 'i2c_bus' || Object.values(b.fields).some(v => hasBuiltin('i2c_bus', v)))
  // `ab_i2cRead` n'est appelé que par les lectures I²C : un bloc `begin` ou `write` seul ne doit pas l'émettre.
  const hasI2cRead = all.some(b => (b.key === 'i2c_bus' && b.fields.mode === 'read') || Object.values(b.fields).some(v => hasBuiltin('i2c_bus', v)))
  const hasSPI = all.some(b => b.key === 'spi_bus' || Object.values(b.fields).some(v => hasBuiltin('spi_bus', v)))
  const hasIRQ = all.some(b => b.key === 'external_interrupt' || Object.values(b.fields).some(v => hasBuiltin('external_interrupt', v)))
  const hasUltrasonic = all.some(b => b.key === 'ultrasonic_distance' || Object.values(b.fields).some(v => hasBuiltin('ultrasonic_distance', v)))
  const hasAdvancedLCD = all.some(b => (b.key.startsWith('lcd_') && b.key !== 'lcd_i2c') || Object.values(b.fields).some(v => hasBuiltin('lcd_menu', v) || hasBuiltin('lcd_page', v)))
  const hasLCD = hasAdvancedLCD || all.some(b => b.key === 'lcd_i2c')
  const hasShift = all.some(b => b.key === 'shift_register')
  const timers = all.filter(b => b.key === 'nonblocking_timer' && b.fields.mode !== 'reset')
  const timerName = (id: string) => `ab_timer_${sanitizeIdentifier(id)}`
  const hasJoystick = all.some(b => b.key === 'analog_joystick' || Object.values(b.fields).some(v => hasBuiltin('analog_joystick', v)))
  const hasEncoder = all.some(b => b.key === 'rotary_encoder' || Object.values(b.fields).some(v => hasBuiltin('rotary_encoder', v)))
  const hasStepper = all.some(b => b.key === 'stepper_motor' || Object.values(b.fields).some(v => hasBuiltin('stepper_motor', v)))
  const hasNeo = all.some(b => b.key === 'neopixel_strip')
  const hasState = all.some(b => ['state_machine','state_branch','state_transition'].includes(b.key) || Object.values(b.fields).some(v => hasBuiltin('state_transition', v)))
  const initialState = integer(all.find(b => b.key === 'state_machine')?.fields.initial ?? 0, -32768, 32767)
  const hasDebounce = all.some(b => b.key === 'button_debounce' || Object.values(b.fields).some(v => hasBuiltin('button_debounce', v)))
  const arraySizes = new Map<string, number>()
  for (const b of all) {
    if (b.key === 'array_data' && b.fields.mode === 'declare') {
      const name = String(b.fields.name ?? '').trim()
      if (name && !arraySizes.has(name)) arraySizes.set(name, integer(b.fields.size, 1, 64))
    }
  }
  const arraySymbol = (name: string): string => `ab_array_${sanitizeIdentifier(name)}`
  const arrayIndex = (name: string, index: string): string =>
    `constrain((long)(${index}), 0L, ${(arraySizes.get(name) ?? 1) - 1}L)`
  const debounceMode = (mode: FieldValue | undefined): number => mode === 'pressed' ? 1 : mode === 'released' ? 2 : 0

  const matrixHelpers: string[] = []
  function hasBuiltin(key: string, value: FieldValue | undefined): boolean {
    if (isFieldBuiltin(value)) return value.key === key || Object.values(value.args).some(v => hasBuiltin(key, v))
    if (isFieldOperation(value)) return hasBuiltin(key, value.left) || hasBuiltin(key, value.right)
    if (isFieldFunctionCall(value)) return Object.values(value.args).some(v => hasBuiltin(key, v))
    return false
  }
  const needsMap = (mode: string) => all.some(block => block.key === 'op_map' && block.fields.mode === mode ||
    Object.values(block.fields).some(value => hasBuiltin('op_map', value) && nestedMapMode(value, mode)))
  function nestedMapMode(value: FieldValue | undefined, mode: string): boolean {
    if (isFieldBuiltin(value)) return value.key === 'op_map' && value.args.mode === mode ||
      Object.values(value.args).some(v => nestedMapMode(v, mode))
    if (isFieldOperation(value)) return nestedMapMode(value.left, mode) || nestedMapMode(value.right, mode)
    if (isFieldFunctionCall(value)) return Object.values(value.args).some(v => nestedMapMode(v, mode))
    return false
  }
  const mapHelper = (type: 'float' | 'double') => `${type} ab_map${type === 'float' ? 'Float' : 'Double'}(${type} x, ${type} inMin, ${type} inMax, ${type} outMin, ${type} outMax) {
  if (inMin == inMax) return outMin;
  return (x - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
}`
  const helperNames = new Map<string, string>()
  let helperIndex = 0

  for (const block of all) {
    if (block.key !== 'matrix_draw' && block.key !== 'matrix_custom') continue
    const dynamicPattern = block.key === 'matrix_draw' && ((isFieldReference(block.fields.pattern) || isFieldParameterReference(block.fields.pattern) || isFieldFunctionCall(block.fields.pattern) || isFieldBuiltin(block.fields.pattern)) || isFieldOperation(block.fields.pattern))
    const name = dynamicPattern ? 'Selection' : block.key === 'matrix_draw' ? String(block.fields.pattern ?? 'Vide') : String(block.fields.name ?? 'MonMotif')
    const grid = block.key === 'matrix_draw' ? (matrixPatterns[name] ?? matrixPatterns.Vide!) : normalizeGrid(block.fields.grid)
    const identifier = `matrix_${sanitizeIdentifier(name)}_${++helperIndex}`
    helperNames.set(block.id, identifier)
    if (dynamicPattern) {
      // Reference is a numeric pattern index in the order of matrixPatterns (0..6).
      const patterns = Object.values(matrixPatterns)
      const rows = patterns.map(pattern => `  {\n${asRows(pattern).map(row => `  ${row}`).join(',\n')}\n  }`)
      matrixHelpers.push(`const byte ${identifier}[${patterns.length}][8] = {\n${rows.join(',\n')}\n};`)
    } else {
      matrixHelpers.push(`const byte ${identifier}[8] = {\n${asRows(grid).join(',\n')}\n};`)
    }
  }

  const variables = new Map<string, { type: string; init: boolean }>()
  const constants = new Map<string, { type: string; value: FieldValue | undefined; init: boolean }>()
  for (const block of all) {
    if (block.key === 'variable' || block.key === 'constant') {
      const name = String(block.fields.name ?? '')
      const type = typeOfSymbol(block.fields.dataType)
      const mode = block.fields.mode
      if (block.key === 'variable') {
        const existing = variables.get(name)
        variables.set(name, { type: existing?.type ?? type, init: existing?.init === true || mode === 'init' })
      } else {
        const existing = constants.get(name)
        constants.set(name, { type: existing?.type ?? type, value: mode === 'init' ? block.fields.value : existing?.value, init: existing?.init === true || mode === 'init' })
      }
    }
    for (const value of Object.values(block.fields)) {
      for (const ref of referencesIn(value)) {
        if (ref.symbol === 'variable' && !variables.has(ref.name)) variables.set(ref.name, { type: 'int', init: false })
        if (ref.symbol === 'constant' && !constants.has(ref.name)) constants.set(ref.name, { type: 'int', value: 0, init: false })
      }
    }
  }

  const binaryOp = (value: FieldValue | undefined): string => {
    const operator = String(value ?? '==')
    return ['==', '!=', '>', '>=', '<', '<='].includes(operator) ? operator : '=='
  }
  const condition = (b: Block): string => `${expression(b.fields.left)} ${binaryOp(b.fields.operator)} ${expression(b.fields.right)}`

  function statementList(list: Block[], depth: number, insideLoop = false): string[] {
    const pad = '  '.repeat(depth)
    const lines: string[] = []
    let pendingChain = false
    for (const block of list) {
      const start = lines.length
      if (block.key === 'if') {
        lines.push(`${pad}if (${condition(block)}) {`, ...statementList(block.children, depth + 1, insideLoop), `${pad}}`)
        pendingChain = true
      } else if (block.key === 'else_if') {
        // An orphan else-if becomes an ordinary if, so the generated sketch stays compilable.
        lines.push(`${pad}${pendingChain ? 'else if' : 'if'} (${condition(block)}) {`, ...statementList(block.children, depth + 1, insideLoop), `${pad}}`)
        pendingChain = true
      } else if (block.key === 'else') {
        if (pendingChain) lines.push(`${pad}else {`, ...statementList(block.children, depth + 1, insideLoop), `${pad}}`)
        else lines.push(`${pad}// Sinon sans Si précédent : branche ignorée`)
        pendingChain = false
      } else {
        lines.push(...statement(block, depth, insideLoop))
        pendingChain = false
      }
      if (traceBlocks && lines.length > start) {
        lines.splice(start, 0, `${pad}// ABS-MAP-BEGIN:${block.id}`)
        lines.push(`${pad}// ABS-MAP-END:${block.id}`)
      }
    }
    return lines
  }

  function statement(block: Block, depth: number, insideLoop: boolean): string[] {
    const pad = '  '.repeat(depth)
    const f = block.fields
    switch (block.key) {
      case 'param':
      case 'function_def': return []
      case 'state_machine': {
        const out = [`${pad}{`, `${pad}  const long ab_activeSnapshot = ab_stateCurrent;`,
          `${pad}  const long ab_previousSnapshot = ab_statePrevious;`,
          `${pad}  const bool ab_transitionSnapshot = ab_stateChanged;`,
          `${pad}  ab_stateChanged = false;`]
        for (const branch of block.children.filter(child => child.key === 'state_branch')) {
          const state = integer(branch.fields.state, -32768, 32767)
          const guard = branch.fields.mode === 'enter'
            ? `ab_transitionSnapshot && ab_activeSnapshot == ${state}`
            : branch.fields.mode === 'exit'
              ? `ab_transitionSnapshot && ab_previousSnapshot == ${state}`
              : `ab_activeSnapshot == ${state}`
          out.push(`${pad}  if (${guard}) {`, ...statementList(branch.children, depth + 2, insideLoop), `${pad}  }`)
        }
        return [...out, `${pad}}`]
      }
      case 'state_branch': return [`${pad}// Définir ce bloc à l'intérieur d'une machine à états`]
      case 'state_transition': {
        if (f.mode === 'current') return []
        const next = f.mode === 'reset' ? String(initialState) : `(long)(${expression(f.state)})`
        return [`${pad}ab_stateChange(${next});`]
      }
      case 'neopixel_strip': {
        switch (f.mode) {
          case 'begin': return [`${pad}ab_wsBegin((uint8_t)constrain((int)(${expression(f.count)}), 1, 32));`]
          case 'pixel': return [`${pad}ab_wsPixel((uint8_t)constrain((int)(${expression(f.index)}), 0, 31), (uint8_t)(${expression(f.red)}), (uint8_t)(${expression(f.green)}), (uint8_t)(${expression(f.blue)}));`]
          case 'fill': return [`${pad}for (uint8_t i = 0; i < ab_wsCount; ++i) ab_wsPixel(i, (uint8_t)(${expression(f.red)}), (uint8_t)(${expression(f.green)}), (uint8_t)(${expression(f.blue)}));`]
          case 'brightness': return [`${pad}ab_wsBrightness = (uint8_t)(${expression(f.brightness)});`]
          case 'show': return [`${pad}ab_wsShow();`]
          case 'clear': return [`${pad}ab_wsClear();`, `${pad}ab_wsShow();`]
          default: return [`${pad}ab_wsRainbow();`, `${pad}ab_wsShow();`]
        }
      }
      case 'stepper_motor': {
        const step = pinValue(f.stepPin), dir = pinValue(f.dirPin)
        if (f.mode === 'setup') return [`${pad}ab_stepperBegin(${step}, ${dir});`, `${pad}ab_stepperSetSpeed(${numberExpression(f.speed, 1, 2000)});`]
        if (f.mode === 'speed') return [`${pad}ab_stepperSetSpeed(${numberExpression(f.speed, 1, 2000)});`]
        if (f.mode === 'stop') return [`${pad}ab_stepperTarget = ab_stepperPosition;`]
        if (f.mode === 'busy') return []
        const steps = `(long)(${expression(f.steps)})`
        return [`${pad}ab_stepperBegin(${step}, ${dir});`,
          `${pad}ab_stepperTarget = ${f.mode === 'position' ? steps : `ab_stepperPosition ${f.mode === 'backward' ? '-' : '+'} abs(${steps})`};`]
      }
      case 'rotary_encoder': return f.mode === 'reset' ? [`${pad}ab_encoderReset(${pinValue(f.pinA)});`] : []
      case 'type_converter': case 'analog_joystick': return []
      case 'switch_control': {
        const seen = new Set<number>()
        let defaultSeen = false
        const out = [`${pad}switch ((long)(${expression(f.value)})) {`]
        for (const branch of block.children) {
          if (branch.key !== 'switch_branch') continue
          if (branch.fields.mode === 'default') {
            if (defaultSeen) continue
            defaultSeen = true
            out.push(`${pad}  default: {`, ...statementList(branch.children, depth + 2, insideLoop), `${pad}    break;`, `${pad}  }`)
          } else {
            const n = integer(branch.fields.value, -2147483647, 2147483647)
            if (seen.has(n)) continue
            seen.add(n)
            out.push(`${pad}  case ${n}: {`, ...statementList(branch.children, depth + 2, insideLoop), `${pad}    break;`, `${pad}  }`)
          }
        }
        return [...out, `${pad}}`]
      }
      case 'switch_branch': return [`${pad}// Cas à placer dans un bloc switch`]
      case 'loop_control': return insideLoop ? [`${pad}${f.mode === 'continue' ? 'continue' : 'break'};`] : [`${pad}// Contrôle de boucle ignoré hors d'une boucle`]
      case 'nonblocking_timer': {
        if (f.mode === 'reset') return timers.flatMap(t => [`${pad}${timerName(t.id)}_last = millis();`, `${pad}${timerName(t.id)}_fired = false;`])
        const varName = timerName(block.id)
        const check = f.mode === 'after'
          ? `!${varName}_fired && (unsigned long)(millis() - ${varName}_last) >= (unsigned long)(${expression(f.interval)})`
          : `(unsigned long)(millis() - ${varName}_last) >= (unsigned long)(${expression(f.interval)})`
        return [`${pad}if (${check}) {`,
          `${pad}  ${varName}_last = millis();`,
          ...(f.mode === 'after' ? [`${pad}  ${varName}_fired = true;`] : []),
          ...statementList(block.children, depth + 1, insideLoop), `${pad}}`]
      }
      case 'external_interrupt': {
        const pinNumber = integer(f.pin, 2, 3)
        if (f.mode === 'count') return []
        if (f.mode === 'detach') return [`${pad}ab_irqDetach(${pinNumber});`]
        const edge = f.edge === 'LOW' ? 0 : f.edge === 'CHANGE' ? 1 : f.edge === 'FALLING' ? 2 : 3
        return [`${pad}ab_irqAttach(${pinNumber}, ${edge});`]
      }
      case 'ultrasonic_distance': return []
      case 'bit_manipulation':
      case 'bitwise_logic': return []
      case 'spi_bus':
        if (f.mode === 'begin') return [`${pad}ab_spiBegin();`]
        if (f.mode === 'end') return [`${pad}ab_spiEnd();`]
        if (f.mode === 'configure') return [`${pad}ab_spiMode(${integer(f.clockMode, 0, 3)});`]
        return [`${pad}(void)ab_spiTransfer((uint8_t)(${expression(f.value)}));`]
      case 'lcd_value': case 'lcd_format': case 'lcd_glyph': case 'lcd_progress':
      case 'lcd_menu': case 'lcd_page': case 'lcd_scroll': case 'lcd_cursor':
      case 'lcd_region': case 'lcd_indicator':
        return emitLcdBlock(block, expression).map(line => pad + line)
      case 'lcd_i2c':
        if (f.mode === 'begin') return [`${pad}ab_lcdBegin((uint8_t)constrain((int)(${expression(f.address)}), 1, 127), ${integer(f.columns, 16, 20)});`]
        if (f.mode === 'clear') return [`${pad}ab_lcdCommand(0x01);`, `${pad}delayMicroseconds(2000);`]
        if (f.mode === 'cursor') return [`${pad}ab_lcdCursor((uint8_t)constrain((int)(${expression(f.column)}), 0, 19), (uint8_t)constrain((int)(${expression(f.row)}), 0, 3));`]
        if (f.mode === 'backlight') return [`${pad}ab_lcdBacklight(${f.state === 'off' ? 'false' : 'true'});`]
        return [`${pad}ab_lcdPrint(${isFieldReference(f.message) || isFieldOperation(f.message) || isFieldParameterReference(f.message) || isFieldFunctionCall(f.message) || isFieldBuiltin(f.message) ? `String(${expression(f.message)}).c_str()` : `"${escapeCppString(f.message)}"`});`]
      case 'dc_motor': {
        const a = pinValue(f.in1), b = pinValue(f.in2), pwm = pinValue(f.pwm)
        const speed = numberExpression(f.speed, 0, 255)
        const directions = f.mode === 'forward' ? ['HIGH','LOW'] : f.mode === 'reverse' ? ['LOW','HIGH'] : f.mode === 'brake' ? ['HIGH','HIGH'] : ['LOW','LOW']
        return [`${pad}pinMode(${a}, OUTPUT);`, `${pad}pinMode(${b}, OUTPUT);`, `${pad}pinMode(${pwm}, OUTPUT);`,
          ...(f.mode === 'speed' ? [] : [`${pad}digitalWrite(${a}, ${directions[0]});`, `${pad}digitalWrite(${b}, ${directions[1]});`]),
          `${pad}analogWrite(${pwm}, ${f.mode === 'coast' ? '0' : f.mode === 'brake' ? '255' : speed});`]
      }
      case 'shift_register': {
        const data = pinValue(f.dataPin), clock = pinValue(f.clockPin), latch = pinValue(f.latchPin)
        const i = `constrain((int)(${expression(f.index)}), 0, 7)`
        const next = f.mode === 'write' ? `(uint8_t)(${expression(f.value)})` : f.mode === 'reset' ? '0' :
          f.mode === 'set' ? `(uint8_t)(ab_shiftValue | (1 << ${i}))` : `(uint8_t)(ab_shiftValue & ~(1 << ${i}))`
        return [`${pad}ab_shiftWrite(${data}, ${clock}, ${latch}, ${next});`]
      }
      case 'function_return': return [`${pad}return ${expression(f.value)};`]
      case 'function_call': {
        const fn = getFn(String(f.functionId ?? ''))
        if (!fn) return [`${pad}// Appel de fonction inconnue ignoré`]
        const args = fnParams(fn).map(p => expression(f[`arg_${p.id}`] ?? 0)).join(', ')
        return [`${pad}${fnName(fn)}(${args});`]
      }
      case 'variable':
        if (f.mode === 'init' || f.mode === 'assign') return [`${pad}${symbolName('variable', String(f.name ?? ''))} = ${expression(f.value)};`]
        return []
      case 'constant': return []
      case 'for_loop': {
        const index = counter(block.id)
        const from = expression(f.start)
        const end = expression(f.end)
        const rawStep = expression(f.step)
        const mode = String(f.mode ?? 'croissant')
        const step = mode === 'decroissant' ? `-abs((long)(${rawStep}))` :
          mode === 'croissant' ? `abs((long)(${rawStep}))` : `(long)(${rawStep})`
        const direction = mode === 'decroissant' ? `${index} > (${end})` :
          mode === 'croissant' ? `${index} < (${end})` :
          `((${step}) > 0 ? ${index} < (${end}) : ${index} > (${end}))`
        // Evaluate the step only once so a nested expression cannot change its direction mid-loop.
        const stepName = `ab_step_${sanitizeIdentifier(block.id)}`
        return [`${pad}{`, `${pad}  const long ${stepName} = ${step};`,
          `${pad}  if (${stepName} != 0) {`,
          `${pad}    for (long ${index} = ${from}; ${direction.replaceAll(step, stepName)}; ${index} += ${stepName}) {`,
          ...statementList(block.children, depth + 3, true), `${pad}    }`, `${pad}  }`, `${pad}}`]
      }
      case 'while_loop': {
        const check = expression(f.condition)
        const body = statementList(block.children, depth + 1, true)
        if (f.mode === 'do_while') return [`${pad}do {`, ...body, `${pad}} while (${check});`]
        return [`${pad}while (${check}) {`, ...body, `${pad}}`]
      }
      case 'buzzer': {
        if (f.mode === 'stop') return [`${pad}noTone(${pinValue(f.pin)});`]
        const frequency = numberExpression(f.frequency, 1, 20000)
        return f.mode === 'continuous' ? [`${pad}tone(${pinValue(f.pin)}, ${frequency});`] :
          [`${pad}tone(${pinValue(f.pin)}, ${frequency}, ${numberExpression(f.duration, 0, 60000)});`]
      }
      case 'array_data': {
        if (f.mode !== 'set') return []
        const name = String(f.name ?? '')
        return arraySizes.has(name) ? [`${pad}${arraySymbol(name)}[${arrayIndex(name, expression(f.index))}] = (int)(${expression(f.value)});`] : [`${pad}// Tableau non déclaré : ${sanitizeIdentifier(name)}`]
      }
      case 'eeprom_memory': {
        if (f.mode === 'read') return []
        const method = f.mode === 'write' ? 'write' : 'update'
        return [`${pad}EEPROM.${method}(constrain((int)(${expression(f.address)}), 0, 1023), (uint8_t)(${expression(f.value)}));`]
      }
      case 'i2c_bus': {
        // `Wire.begin()` est déjà émis une fois par le prologue de setup dès qu'un bloc I²C ou LCD existe :
        // le bloc `begin` ne réémet rien pour éviter le doublon (round-trip d'import).
        if (f.mode === 'begin') return []
        if (f.mode === 'read') return [`${pad}(void)ab_i2cRead((uint8_t)(constrain((int)(${expression(f.address)}), 1, 127)));`]
        return [`${pad}Wire.beginTransmission((uint8_t)(constrain((int)(${expression(f.address)}), 1, 127)));`,
          `${pad}Wire.write((uint8_t)(${expression(f.value)}));`, `${pad}(void)Wire.endTransmission();`]
      }
      case 'pin_mode': return [`${pad}pinMode(${pinValue(f.pin)}, ${isFieldReference(f.mode) ? expression(f.mode) : f.mode === 'INPUT_PULLUP' ? 'INPUT_PULLUP' : f.mode === 'INPUT' ? 'INPUT' : 'OUTPUT'});`]
      case 'digital_write': return [`${pad}digitalWrite(${pinValue(f.pin)}, ${isFieldReference(f.state) || isFieldOperation(f.state) || isFieldParameterReference(f.state) || isFieldFunctionCall(f.state) || isFieldBuiltin(f.state) ? expression(f.state) : f.state === 'HIGH' ? 'HIGH' : 'LOW'});`]
      case 'analog_write': return [`${pad}analogWrite(${pinValue(f.pin)}, ${numberExpression(f.val, 0, 255)});`]
      case 'delay': return [`${pad}delay(${numberExpression(f.ms, 0, 60000)});`]
      case 'serial_begin': return [`${pad}Serial.begin(${numberExpression(f.baud, 300, 2000000)});`]
      case 'serial_print': return [`${pad}Serial.println(${isFieldReference(f.msg) || isFieldOperation(f.msg) || isFieldParameterReference(f.msg) || isFieldFunctionCall(f.msg) || isFieldBuiltin(f.msg) ? expression(f.msg) : serialExpression(f.msg)});`]
      case 'servo_write': {
        const servo = isFieldReference(f.pin) || isFieldOperation(f.pin) || isFieldParameterReference(f.pin) || isFieldFunctionCall(f.pin) || isFieldBuiltin(f.pin) ? `servoBlock_${sanitizeIdentifier(block.id)}` : `servoPin${pin(f.pin)}`
        return [`${pad}${servo}.write(${numberExpression(f.angle, 0, 180)});`]
      }
      case 'matrix_draw':
      case 'matrix_custom': {
        const identifier = helperNames.get(block.id)
        if (!identifier) return []
        const brightness = block.key === 'matrix_draw' ? numberExpression(f.brightness, 1, 15) : '8'
        const row = block.key === 'matrix_draw' && (isFieldReference(f.pattern) || isFieldOperation(f.pattern) || isFieldParameterReference(f.pattern) || isFieldFunctionCall(f.pattern) || isFieldBuiltin(f.pattern)) ? `${identifier}[constrain(${expression(f.pattern)}, 0, 6)][row]` : `${identifier}[row]`
        return [`${pad}lc.setIntensity(0, ${brightness});`, `${pad}for (int row = 0; row < 8; ++row) {`, `${pad}  lc.setRow(0, row, ${row});`, `${pad}}`]
      }
      case 'setup':
      case 'loop': return statementList(block.children, depth, insideLoop)
      default: return []
    }
  }

  const explicitSetup = blocks.filter(b => b.key === 'setup')
  const explicitLoop = blocks.filter(b => b.key === 'loop')
  const implicit = blocks.filter(b => b.key !== 'setup' && b.key !== 'loop' && b.key !== 'function_def')
  const setupStatements = explicitSetup.flatMap(b => {
    const lines = statementList(b.children, 1)
    return traceBlocks && lines.length ? [`  // ABS-MAP-BEGIN:${b.id}`, ...lines, `  // ABS-MAP-END:${b.id}`] : lines
  })
  const loopStatements = statementList([...explicitLoop.flatMap(b => b.children), ...implicit], 1)
  const headers = ['// Code C++ généré par ArduinoBlock Studio', '#include <Arduino.h>']
  if (hasServo) headers.push('#include <Servo.h>')
  if (hasMatrix) headers.push('#include <LedControl.h>')
  if (hasEEPROM) headers.push('#include <avr/io.h>', '#include <avr/interrupt.h>')
  if (hasWire || hasLCD) headers.push('#include <Wire.h>')
  if (hasSPI || hasIRQ || hasNeo) headers.push('#include <avr/io.h>', '#include <avr/interrupt.h>')
  if (hasJoystick) headers.push('#include <math.h>')
  if (all.some(b => b.key === 'math_function' || Object.values(b.fields).some(v => hasBuiltin('math_function', v)))) headers.push('#include <math.h>')
  for (const header of libraryHeaders(libraries)) if (!headers.includes(header)) headers.push(header)
  const globals: string[] = functions.map(fn => `${fnSignature(fn)};`)
  for (const [name, def] of variables) globals.push(`${def.type} ${symbolName('variable', name)} = 0;`)
  for (const [name, def] of constants) globals.push(`const ${def.type} ${symbolName('constant', name)} = ${expression(def.value)};`)
  for (const servoPin of staticServos) globals.push(`Servo servoPin${servoPin};`)
  for (const dynamic of dynamicServos) globals.push(`Servo servoBlock_${sanitizeIdentifier(dynamic.id)};`)
  if (hasMatrix) globals.push('LedControl lc = LedControl(12, 11, 10, 1); // DIN, CLK, CS, devices')
  for (const [name, size] of arraySizes) globals.push(`int ${arraySymbol(name)}[${size}] = {};`)
  globals.push(...matrixHelpers)
  for (const timer of timers) globals.push(`unsigned long ${timerName(timer.id)}_last = 0;`, `bool ${timerName(timer.id)}_fired = false;`)

  // Prototypes are emitted before globals so a value initializer may call a function.
  const preSetup = [
    ...(hasWire || hasLCD ? ['  Wire.begin();'] : []),
    ...(hasSPI ? ['  ab_spiBegin();'] : []),
    ...(hasNeo ? ['  ab_wsBegin(8);'] : []),
    ...timers.map(t => `  ${timerName(t.id)}_last = millis();`),
    ...(hasMatrix ? ['  lc.shutdown(0, false);', '  lc.setIntensity(0, 8);', '  lc.clearDisplay(0);'] : []),
    ...staticServos.map(servoPin => `  servoPin${servoPin}.attach(${servoPin});`),
    ...dynamicServos.map(b => `  servoBlock_${sanitizeIdentifier(b.id)}.attach(${pinValue(b.fields.pin)});`),
  ]
  const supportHelpers: string[] = []
  if (hasState) supportHelpers.push(`long ab_stateCurrent = ${initialState};
long ab_statePrevious = ${initialState};
bool ab_stateChanged = true;
void ab_stateChange(long target) {
  if (ab_stateCurrent == target) return;
  ab_statePrevious = ab_stateCurrent;
  ab_stateCurrent = target;
  ab_stateChanged = true;
}`)
  if (hasJoystick) supportHelpers.push(`float ab_joystick(uint8_t mode, uint8_t xPin, uint8_t yPin, uint8_t buttonPin, int deadzone) {
  if (mode == 3) { pinMode(buttonPin, INPUT_PULLUP); return digitalRead(buttonPin) == LOW ? 1 : 0; }
  const int x = analogRead(xPin), y = analogRead(yPin);
  if (mode == 0) return x;
  if (mode == 1) return y;
  const int dx = x - 512, dy = y - 512;
  if (abs(dx) <= deadzone && abs(dy) <= deadzone) return 0;
  if (mode == 2) return abs(dx) >= abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 4);
  float a = atan2f((float)dy, (float)dx) * 57.2957795f;
  return a < 0 ? a + 360.0f : a;
}`)
  if (hasEncoder) supportHelpers.push(`static int32_t ab_encoderPositions[14] = {};
static int32_t ab_encoderPrevious[14] = {};
static uint8_t ab_encoderLast[14] = {};
static bool ab_encoderReady[14] = {};
int32_t ab_encoder(uint8_t pinA, uint8_t pinB, uint8_t mode) {
  if (pinA >= 14 || pinB >= 14) return 0;
  pinMode(pinA, INPUT_PULLUP);
  pinMode(pinB, INPUT_PULLUP);
  const uint8_t state = ((digitalRead(pinA) == HIGH) << 1) | (digitalRead(pinB) == HIGH);
  if (!ab_encoderReady[pinA]) { ab_encoderLast[pinA] = state; ab_encoderReady[pinA] = true; }
  const uint8_t transition = (ab_encoderLast[pinA] << 2) | state;
  const int8_t directions[16] = {0, -1, 1, 0, 1, 0, 0, -1, -1, 0, 0, 1, 0, 1, -1, 0};
  const int8_t increment = directions[transition];
  ab_encoderLast[pinA] = state;
  ab_encoderPositions[pinA] += increment;
  const int32_t previous = ab_encoderPrevious[pinA];
  ab_encoderPrevious[pinA] = ab_encoderPositions[pinA];
  if (mode == 1) return increment == 0 ? 0 : (increment > 0 ? 1 : -1);
  if (mode == 2) return ab_encoderPositions[pinA] - previous;
  return ab_encoderPositions[pinA];
}
void ab_encoderReset(uint8_t pinA) {
  if (pinA >= 14) return;
  ab_encoderPositions[pinA] = ab_encoderPrevious[pinA] = 0;
  ab_encoderReady[pinA] = false;
}`)
  if (hasStepper) supportHelpers.push(`static uint8_t ab_stepPin = 4, ab_dirPin = 5;
static long ab_stepperPosition = 0, ab_stepperTarget = 0;
static unsigned long ab_stepInterval = 5000, ab_stepAt = 0;
void ab_stepperBegin(uint8_t stepPin, uint8_t dirPin) {
  ab_stepPin = stepPin; ab_dirPin = dirPin;
  pinMode(ab_stepPin, OUTPUT); pinMode(ab_dirPin, OUTPUT);
}
void ab_stepperSetSpeed(long speed) {
  speed = constrain(speed, 1L, 2000L);
  ab_stepInterval = 1000000UL / (unsigned long)speed;
}
bool ab_stepperBusy() { return ab_stepperPosition != ab_stepperTarget; }
void ab_stepperTick() {
  if (!ab_stepperBusy()) return;
  const unsigned long now = micros();
  if ((unsigned long)(now - ab_stepAt) < ab_stepInterval) return;
  ab_stepAt = now;
  const bool positive = ab_stepperTarget > ab_stepperPosition;
  digitalWrite(ab_dirPin, positive ? HIGH : LOW);
  digitalWrite(ab_stepPin, HIGH);
  delayMicroseconds(3);
  digitalWrite(ab_stepPin, LOW);
  ab_stepperPosition += positive ? 1 : -1;
}`)
  if (hasNeo) supportHelpers.push(`// WS2812 GRB stream encoded as three SPI symbols at 2 MHz (D11/MOSI).
// A single strip, at most 32 LEDs; timings require validation on the strip variant.
static uint8_t ab_wsColors[32][3] = {};
static uint8_t ab_wsCount = 8, ab_wsBrightness = 255;
void ab_wsBegin(uint8_t count) {
  ab_wsCount = constrain((int)count, 1, 32);
  pinMode(10, OUTPUT);
  digitalWrite(10, HIGH);
  pinMode(11, OUTPUT);
  digitalWrite(11, LOW);
}
void ab_wsPixel(uint8_t index, uint8_t red, uint8_t green, uint8_t blue) {
  if (index >= ab_wsCount) return;
  ab_wsColors[index][0] = green; ab_wsColors[index][1] = red; ab_wsColors[index][2] = blue;
}
void ab_wsClear() {
  for (uint8_t i = 0; i < ab_wsCount; ++i) for (uint8_t j = 0; j < 3; ++j) ab_wsColors[i][j] = 0;
}
void ab_wsRainbow() {
  for (uint8_t i = 0; i < ab_wsCount; ++i) {
    const uint8_t h = (uint16_t)i * 255 / ab_wsCount;
    ab_wsPixel(i, h < 85 ? 255 - h * 3 : h < 170 ? 0 : (h - 170) * 3,
      h < 85 ? h * 3 : h < 170 ? 255 - (h - 85) * 3 : 0,
      h < 85 ? 0 : h < 170 ? (h - 85) * 3 : 255 - (h - 170) * 3);
  }
}
void ab_wsByte(uint8_t value) {
  uint32_t packed = 0;
  for (uint8_t b = 0; b < 8; ++b) {
    packed = (packed << 3) | ((value & 0x80) ? 0x06 : 0x04);
    value <<= 1;
  }
  for (int8_t j = 2; j >= 0; --j) {
    SPDR = (uint8_t)(packed >> (j * 8));
    while (!(SPSR & _BV(SPIF))) {}
  }
}
void ab_wsShow() {
  const uint8_t oldSreg = SREG, oldSpcr = SPCR, oldSpsr = SPSR;
  cli();
  SPCR = _BV(SPE) | _BV(MSTR) | _BV(SPR0);
  SPSR = _BV(SPI2X); // 16 MHz / 8 = 2 MHz
  for (uint8_t i = 0; i < ab_wsCount; ++i) {
    for (uint8_t c = 0; c < 3; ++c) ab_wsByte((uint16_t)ab_wsColors[i][c] * ab_wsBrightness / 255);
  }
  SPCR = oldSpcr;
  SPSR = oldSpsr;
  SREG = oldSreg;
  digitalWrite(11, LOW);
  delayMicroseconds(100);
}`)
  if (hasIRQ) supportHelpers.push(`// INT0/D2 and INT1/D3: use ATmega328P registers because the WASM AVR linker lacks attachInterrupt().
static volatile unsigned long ab_irqCounts[2] = {};
ISR(INT0_vect) { ++ab_irqCounts[0]; }
ISR(INT1_vect) { ++ab_irqCounts[1]; }
void ab_irqAttach(uint8_t pin, uint8_t edgeMode) {
  if (pin != 2 && pin != 3) return;
  edgeMode &= 3;
  const uint8_t saved = SREG;
  cli();
  if (pin == 2) {
    EIMSK &= (uint8_t)~_BV(INT0);
    EICRA = (EICRA & (uint8_t)~(_BV(ISC01) | _BV(ISC00)))
      | ((edgeMode & 2) ? _BV(ISC01) : 0) | ((edgeMode & 1) ? _BV(ISC00) : 0);
    EIFR = _BV(INTF0);
    EIMSK |= _BV(INT0);
  } else {
    EIMSK &= (uint8_t)~_BV(INT1);
    EICRA = (EICRA & (uint8_t)~(_BV(ISC11) | _BV(ISC10)))
      | ((edgeMode & 2) ? _BV(ISC11) : 0) | ((edgeMode & 1) ? _BV(ISC10) : 0);
    EIFR = _BV(INTF1);
    EIMSK |= _BV(INT1);
  }
  SREG = saved;
}
void ab_irqDetach(uint8_t pin) {
  const uint8_t saved = SREG;
  cli();
  if (pin == 2) EIMSK &= (uint8_t)~_BV(INT0);
  if (pin == 3) EIMSK &= (uint8_t)~_BV(INT1);
  SREG = saved;
}
unsigned long ab_irqRead(uint8_t pin) {
  if (pin != 2 && pin != 3) return 0;
  const uint8_t saved = SREG;
  cli();
  const unsigned long value = ab_irqCounts[pin - 2];
  SREG = saved;
  return value;
}`)
  if (hasUltrasonic) supportHelpers.push(`long ab_ultrasonic(uint8_t trig, uint8_t echo, unsigned long timeout, uint8_t unit) {
  pinMode(trig, OUTPUT);
  pinMode(echo, INPUT);
  digitalWrite(trig, LOW);
  delayMicroseconds(2);
  digitalWrite(trig, HIGH);
  delayMicroseconds(10);
  digitalWrite(trig, LOW);
  const unsigned long duration = pulseIn(echo, HIGH, timeout);
  if (!duration) return 0;
  return unit == 1 ? (long)(duration * 10UL / 58UL) : unit == 2 ? (long)(duration / 148UL) : (long)(duration / 58UL);
}`)
  if (hasSPI) supportHelpers.push(`void ab_spiBegin() {
  pinMode(10, OUTPUT);
  digitalWrite(10, HIGH);
  pinMode(11, OUTPUT);
  pinMode(13, OUTPUT);
  SPCR = _BV(SPE) | _BV(MSTR) | _BV(SPR0);
  SPSR = 0;
}
void ab_spiEnd() { SPCR &= (uint8_t)~_BV(SPE); }
void ab_spiMode(uint8_t mode) {
  SPCR = (SPCR & (uint8_t)~(_BV(CPOL) | _BV(CPHA))) | ((mode & 2) ? _BV(CPOL) : 0) | ((mode & 1) ? _BV(CPHA) : 0);
}
uint8_t ab_spiTransfer(uint8_t value) {
  SPDR = value;
  while (!(SPSR & _BV(SPIF))) {}
  return SPDR;
}`)
  if (hasLCD) supportHelpers.push(`static uint8_t ab_lcdAddr = 39, ab_lcdLight = 8, ab_lcdColumns = 16;
void ab_lcdNibble(uint8_t nibble, uint8_t rs) {
  const uint8_t data = (nibble & 0xF0) | ab_lcdLight | rs;
  Wire.beginTransmission(ab_lcdAddr);
  Wire.write(data | 0x04);
  Wire.endTransmission();
  delayMicroseconds(1);
  Wire.beginTransmission(ab_lcdAddr);
  Wire.write(data & (uint8_t)~0x04);
  Wire.endTransmission();
  delayMicroseconds(50);
}
void ab_lcdByte(uint8_t value, uint8_t rs) {
  ab_lcdNibble(value & 0xF0, rs);
  ab_lcdNibble((uint8_t)(value << 4), rs);
}
void ab_lcdCommand(uint8_t value) { ab_lcdByte(value, 0); }
void ab_lcdBegin(uint8_t address, uint8_t columns) {
  ab_lcdAddr = address;
  ab_lcdColumns = columns;
  delay(50);
  ab_lcdNibble(0x30, 0); delay(5);
  ab_lcdNibble(0x30, 0); delayMicroseconds(150);
  ab_lcdNibble(0x30, 0);
  ab_lcdNibble(0x20, 0);
  ab_lcdCommand(0x28);
  ab_lcdCommand(0x0C);
  ab_lcdCommand(0x06);
  ab_lcdCommand(0x01); delay(2);
}
void ab_lcdPrint(const char* text) {
  while (*text) ab_lcdByte((uint8_t)*text++, 1);
}
void ab_lcdCursor(uint8_t column, uint8_t row) {
  const uint8_t offsets[4] = {0x00, 0x40, 0x14, 0x54};
  ab_lcdCommand(0x80 | (offsets[row & 3] + (column % ab_lcdColumns)));
}
void ab_lcdBacklight(bool on) {
  ab_lcdLight = on ? 0x08 : 0;
  Wire.beginTransmission(ab_lcdAddr);
  Wire.write(ab_lcdLight);
  Wire.endTransmission();
}`)
  if (hasAdvancedLCD) supportHelpers.push(lcdAdvancedHelpers)
  if (hasShift) supportHelpers.push(`uint8_t ab_shiftValue = 0;
void ab_shiftWrite(uint8_t dataPin, uint8_t clockPin, uint8_t latchPin, uint8_t value) {
  pinMode(dataPin, OUTPUT);
  pinMode(clockPin, OUTPUT);
  pinMode(latchPin, OUTPUT);
  ab_shiftValue = value;
  digitalWrite(latchPin, LOW);
  shiftOut(dataPin, clockPin, MSBFIRST, value);
  digitalWrite(latchPin, HIGH);
}`)
  if (hasEEPROM) supportHelpers.push(`// ATmega328P EEPROM registers: independent of the WASM linker's missing AVR-LibC routines.
struct ab_EEPROMClass {
  uint8_t read(int address) const {
    while (EECR & _BV(EEPE)) {}
    EEAR = (uint16_t)address;
    EECR |= _BV(EERE);
    return EEDR;
  }
  void write(int address, uint8_t value) const {
    while (EECR & _BV(EEPE)) {}
    const uint8_t savedSreg = SREG;
    cli();
    EEAR = (uint16_t)address;
    EEDR = value;
    EECR |= _BV(EEMPE);
    EECR |= _BV(EEPE);
    SREG = savedSreg;
  }
  void update(int address, uint8_t value) const {
    if (read(address) != value) write(address, value);
  }
};
static ab_EEPROMClass EEPROM;`)
  if (hasI2cRead) supportHelpers.push(`int ab_i2cRead(uint8_t address) {
  Wire.requestFrom(address, (uint8_t)1);
  return Wire.available() > 0 ? Wire.read() : -1;
}`)
  if (hasDebounce) supportHelpers.push(`bool ab_debounce(uint8_t pin, bool highActive, unsigned long interval, uint8_t mode) {
  if (pin >= 14) return false;
  static bool initialized[14] = {};
  static bool raw[14] = {};
  static bool stable[14] = {};
  static unsigned long changed[14] = {};
  const bool reading = digitalRead(pin) == (highActive ? HIGH : LOW);
  const unsigned long now = millis();
  if (!initialized[pin]) {
    initialized[pin] = true;
    raw[pin] = stable[pin] = reading;
    changed[pin] = now;
  }
  if (reading != raw[pin]) { raw[pin] = reading; changed[pin] = now; }
  const bool old = stable[pin];
  if ((unsigned long)(now - changed[pin]) >= interval) stable[pin] = raw[pin];
  return mode == 1 ? (!old && stable[pin]) : mode == 2 ? (old && !stable[pin]) : stable[pin];
}`)
  const functionDefinitions = functions.map(fn => {
    const body = fn.children.filter(block => block.key !== 'param' || block.fields.usage === 'use')
    const last = body[body.length - 1]
    // The implicit fallback is unnecessary after an explicit final return.
    const fallback = last?.key === 'function_return' ? [] : ['  return 0;']
    const lines = [`${fnSignature(fn)} {`, ...statementList(body, 1), ...fallback, '}']
    return (traceBlocks ? [`// ABS-MAP-BEGIN:${fn.id}`, ...lines, `// ABS-MAP-END:${fn.id}`] : lines).join('\n')
  })
  return [
    headers.join('\n'),
    ...(needsMap('float') ? [mapHelper('float')] : []),
    ...(needsMap('double') ? [mapHelper('double')] : []),
    ...supportHelpers,
    globals.length ? globals.join('\n\n') : '',
    ...functionDefinitions,
    'void setup() {',
    ...(preSetup.length || setupStatements.length ? [...preSetup, ...setupStatements] : ['  // Vos configurations ici']),
    '}',
    '',
    'void loop() {',
    ...(hasStepper ? ['  ab_stepperTick();'] : []),
    ...(hasAdvancedLCD ? ['  ab_lcdScrollTick();'] : []),
    ...(loopStatements.length ? loopStatements : ['  // Votre code principal ici']),
    '}',
  ].join('\n').replace(/\n{3,}/g, '\n\n') + '\n'
}
