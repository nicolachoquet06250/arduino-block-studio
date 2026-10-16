import { matrixPatterns, normalizeGrid } from '@/data/matrixPatterns'
import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '@/types/blocks'
import { referencesIn } from '@/services/operations'
import { parameterTypes } from '@/types/blocks'
import { isValidCppParameterName } from '@/services/parameterIdentifiers'
import { normalizeValueType } from '@/services/valueTypes'
import type { Block, FieldValue, FunctionParameter, FieldFunctionCall, FieldBuiltin } from '@/types/blocks'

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
export function generateArduinoCode(blocks: Block[]): string {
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
  const arrayIdentifier = (name: FieldValue | undefined) => `ab_array_${sanitizeIdentifier(String(name ?? 'valeurs'))}`
  const arrayDeclarations = new Map<string, { name: string; size: number; type: string }>()
  const arrayName = (fields: Record<string, FieldValue>) => String(fields.name ?? 'valeurs')
  const arrayType = (fields: Record<string, FieldValue>): string =>
    ['int', 'long', 'float', 'byte'].includes(String(fields.dataType)) ? String(fields.dataType) : 'int'
  function collectArray(fields: Record<string, FieldValue>) {
    const name = arrayName(fields)
    if (!arrayDeclarations.has(name)) arrayDeclarations.set(name, {
      name: arrayIdentifier(name),
      size: integer(fields.size ?? 8, 1, 64),
      type: arrayType(fields),
    })
  }
  function visitValue(value: FieldValue | undefined, action: (builtin: FieldBuiltin) => void) {
    if (isFieldBuiltin(value)) {
      action(value)
      Object.values(value.args).forEach(arg => visitValue(arg, action))
    } else if (isFieldOperation(value)) {
      visitValue(value.left, action); visitValue(value.right, action)
    } else if (isFieldFunctionCall(value)) {
      Object.values(value.args).forEach(arg => visitValue(arg, action))
    }
  }
  for (const block of all) {
    if (block.key === 'array') collectArray(block.fields)
    Object.values(block.fields).forEach(value =>
      visitValue(value, builtin => { if (builtin.key === 'array') collectArray(builtin.args) }))
  }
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
      case 'random_number':
        return f.mode === 'interval' ? `random((long)(${expr('min')}), (long)(${expr('max')}))` :
          `random((long)(${expr('max')}))`
      case 'math_function': {
        const a = expr('value'), b = expr('other')
        switch (f.mode) {
          case 'min': return `fmin((float)(${a}), (float)(${b}))`
          case 'max': return `fmax((float)(${a}), (float)(${b}))`
          case 'sqrt': return `sqrt((float)(${a}))`
          case 'pow': return `pow((float)(${a}), (float)(${b}))`
          case 'round': return `round((float)(${a}))`
          default: return `fabs((float)(${a}))`
        }
      }
      case 'constrain_value': return `constrain((float)(${expr('value')}), (float)(${expr('min')}), (float)(${expr('max')}))`
      case 'array': return `ab_read_${sanitizeIdentifier(arrayName(f))}((long)(${expr('index')}))`
      case 'time_micros': return f.mode === 'elapsed' ? `(micros() - (unsigned long)(${expr('from')}))` : 'micros()'
      case 'pulse_in': return `pulseIn(${pinValue(f.pin)}, ${f.level === 'LOW' ? 'LOW' : 'HIGH'}, (unsigned long)(${expr('timeout')}))`
      case 'serial_available': return 'Serial.available()'
      case 'button_debounce': return `ab_buttonRead(${pinValue(f.pin)}, ${f.active === 'LOW' ? 'true' : 'false'}, (unsigned long)(${expr('debounce')}), ${f.mode === 'just_pressed' ? 1 : f.mode === 'just_released' ? 2 : 0})`
      case 'eeprom': return `EEPROM.read((int)constrain((long)(${expr('address')}), 0L, 1023L))`
      case 'i2c': return '(Wire.available() ? Wire.read() : -1)'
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
  const needsFeature = (key: string) => all.some(block => block.key === key ||
    Object.values(block.fields).some(value => {
      let found = false
      visitValue(value, builtin => { if (builtin.key === key) found = true })
      return found
    }))
  const needsEEPROM = needsFeature('eeprom')
  const needsWire = needsFeature('i2c')
  const needsButton = needsFeature('button_debounce')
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

  function statementList(list: Block[], depth: number): string[] {
    const pad = '  '.repeat(depth)
    const lines: string[] = []
    let pendingChain = false
    for (const block of list) {
      if (block.key === 'if') {
        lines.push(`${pad}if (${condition(block)}) {`, ...statementList(block.children, depth + 1), `${pad}}`)
        pendingChain = true
      } else if (block.key === 'else_if') {
        // An orphan else-if becomes an ordinary if, so the generated sketch stays compilable.
        lines.push(`${pad}${pendingChain ? 'else if' : 'if'} (${condition(block)}) {`, ...statementList(block.children, depth + 1), `${pad}}`)
        pendingChain = true
      } else if (block.key === 'else') {
        if (pendingChain) lines.push(`${pad}else {`, ...statementList(block.children, depth + 1), `${pad}}`)
        else lines.push(`${pad}// Sinon sans Si précédent : branche ignorée`)
        pendingChain = false
      } else {
        lines.push(...statement(block, depth))
        pendingChain = false
      }
    }
    return lines
  }

  function statement(block: Block, depth: number): string[] {
    const pad = '  '.repeat(depth)
    const f = block.fields
    switch (block.key) {
      case 'param':
      case 'function_def': return []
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
          ...statementList(block.children, depth + 3), `${pad}    }`, `${pad}  }`, `${pad}}`]
      }
      case 'while_loop': {
        const check = expression(f.condition)
        const body = statementList(block.children, depth + 1)
        if (f.mode === 'do_while') return [`${pad}do {`, ...body, `${pad}} while (${check});`]
        return [`${pad}while (${check}) {`, ...body, `${pad}}`]
      }
      case 'array': {
        const name = arrayName(f), decl = arrayDeclarations.get(name)
        if (!decl) return []
        if (f.mode === 'declare') {
          const fill = expression(f.value)
          return [`${pad}for (int ab_index = 0; ab_index < ${decl.size}; ++ab_index) ${decl.name}[ab_index] = ${fill};`]
        }
        if (f.mode === 'write') {
          const index = `ab_index_${sanitizeIdentifier(block.id)}`
          return [`${pad}{`, `${pad}  const long ${index} = (long)(${expression(f.index)});`,
            `${pad}  if (${index} >= 0 && ${index} < ${decl.size}) ${decl.name}[${index}] = ${expression(f.value)};`,
            `${pad}}`]
        }
        return []
      }
      case 'eeprom': {
        if (f.mode === 'read') return []
        const op = f.mode === 'update' ? 'update' : 'write'
        return [`${pad}EEPROM.${op}((int)constrain((long)(${expression(f.address)}), 0L, 1023L), (byte)constrain((long)(${expression(f.value)}), 0L, 255L));`]
      }
      case 'i2c': {
        if (f.mode === 'init') return [`${pad}Wire.begin();`]
        if (f.mode === 'write') return [
          `${pad}Wire.beginTransmission((uint8_t)constrain((long)(${expression(f.address)}), 0L, 127L));`,
          `${pad}Wire.write((uint8_t)(${expression(f.value)}));`,
          `${pad}Wire.endTransmission();`,
        ]
        if (f.mode === 'request') return [`${pad}Wire.requestFrom((uint8_t)constrain((long)(${expression(f.address)}), 0L, 127L), (uint8_t)constrain((long)(${expression(f.quantity)}), 1L, 32L));`]
        return []
      }
      case 'buzzer': {
        if (f.mode === 'stop') return [`${pad}noTone(${pinValue(f.pin)});`]
        const frequency = numberExpression(f.frequency, 1, 20000)
        return f.mode === 'continuous' ? [`${pad}tone(${pinValue(f.pin)}, ${frequency});`] :
          [`${pad}tone(${pinValue(f.pin)}, ${frequency}, ${numberExpression(f.duration, 0, 60000)});`]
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
      case 'loop': return statementList(block.children, depth)
      default: return []
    }
  }

  const explicitSetup = blocks.filter(b => b.key === 'setup')
  const explicitLoop = blocks.filter(b => b.key === 'loop')
  const implicit = blocks.filter(b => b.key !== 'setup' && b.key !== 'loop' && b.key !== 'function_def')
  const setupStatements = explicitSetup.flatMap(b => statementList(b.children, 1))
  const loopStatements = statementList([...explicitLoop.flatMap(b => b.children), ...implicit], 1)
  const headers = ['// Code C++ généré par ArduinoBlock Studio', '#include <Arduino.h>']
  if (hasServo) headers.push('#include <Servo.h>')
  if (hasMatrix) headers.push('#include <LedControl.h>')
  if (needsEEPROM) headers.push(`#if __has_include(<EEPROM.h>)
#include <EEPROM.h>
#else
#include <avr/eeprom.h>
// AVR WebAssembly assets do not ship Arduino's EEPROM.h; avr-libc provides identical byte operations.
class ABEEPROMCompat {
public:
  byte read(int address) const { return eeprom_read_byte((const uint8_t*)(uintptr_t)address); }
  void write(int address, byte value) const { eeprom_write_byte((uint8_t*)(uintptr_t)address, value); }
  void update(int address, byte value) const { eeprom_update_byte((uint8_t*)(uintptr_t)address, value); }
};
static ABEEPROMCompat EEPROM;
#endif`)
  if (needsWire) headers.push('#include <Wire.h>')
  const globals: string[] = functions.map(fn => `${fnSignature(fn)};`)
  for (const [name, def] of variables) globals.push(`${def.type} ${symbolName('variable', name)} = 0;`)
  for (const [name, def] of constants) globals.push(`const ${def.type} ${symbolName('constant', name)} = ${expression(def.value)};`)
  for (const servoPin of staticServos) globals.push(`Servo servoPin${servoPin};`)
  for (const dynamic of dynamicServos) globals.push(`Servo servoBlock_${sanitizeIdentifier(dynamic.id)};`)
  if (hasMatrix) globals.push('LedControl lc = LedControl(12, 11, 10, 1); // DIN, CLK, CS, devices')
  for (const [name, decl] of arrayDeclarations) {
    globals.push(`${decl.type} ${decl.name}[${decl.size}] = {};`)
    globals.push(`${decl.type} ab_read_${sanitizeIdentifier(name)}(long index) {
  return index >= 0 && index < ${decl.size} ? ${decl.name}[index] : (${decl.type})0;
}`)
  }
  globals.push(...matrixHelpers)
  if (needsButton) globals.push(`bool ab_buttonRead(byte pin, bool activeLow, unsigned long debounceMs, byte mode) {
  static bool initialized[20] = {};
  static bool stable[20] = {};
  static bool lastRaw[20] = {};
  static unsigned long changed[20] = {};
  if (pin >= 20) return false;
  if (!initialized[pin]) pinMode(pin, activeLow ? INPUT_PULLUP : INPUT);
  const bool raw = digitalRead(pin) == (activeLow ? LOW : HIGH);
  if (!initialized[pin]) {
    initialized[pin] = true;
    stable[pin] = raw;
    lastRaw[pin] = raw;
    changed[pin] = millis();
    return mode == 0 && stable[pin];
  }
  if (raw != lastRaw[pin]) { lastRaw[pin] = raw; changed[pin] = millis(); }
  bool pressed = false, released = false;
  if (raw != stable[pin] && millis() - changed[pin] >= debounceMs) {
    pressed = raw;
    released = !raw;
    stable[pin] = raw;
  }
  return mode == 0 ? stable[pin] : mode == 1 ? pressed : released;
}`)
  // Prototypes are emitted before globals so a value initializer may call a function.
  const preSetup = [
    ...(hasMatrix ? ['  lc.shutdown(0, false);', '  lc.setIntensity(0, 8);', '  lc.clearDisplay(0);'] : []),
    ...(needsWire ? ['  Wire.begin();'] : []),
    ...staticServos.map(servoPin => `  servoPin${servoPin}.attach(${servoPin});`),
    ...dynamicServos.map(b => `  servoBlock_${sanitizeIdentifier(b.id)}.attach(${pinValue(b.fields.pin)});`),
  ]
  const functionDefinitions = functions.map(fn => {
    const body = fn.children.filter(block => block.key !== 'param' || block.fields.usage === 'use')
    const last = body[body.length - 1]
    // The implicit fallback is unnecessary after an explicit final return.
    const fallback = last?.key === 'function_return' ? [] : ['  return 0;']
    return [`${fnSignature(fn)} {`, ...statementList(body, 1), ...fallback, '}'].join('\n')
  })
  return [
    headers.join('\n'),
    ...(needsMap('float') ? [mapHelper('float')] : []),
    ...(needsMap('double') ? [mapHelper('double')] : []),
    globals.length ? globals.join('\n\n') : '',
    ...functionDefinitions,
    'void setup() {',
    ...(preSetup.length || setupStatements.length ? [...preSetup, ...setupStatements] : ['  // Vos configurations ici']),
    '}',
    '',
    'void loop() {',
    ...(loopStatements.length ? loopStatements : ['  // Votre code principal ici']),
    '}',
  ].join('\n').replace(/\n{3,}/g, '\n\n') + '\n'
}
