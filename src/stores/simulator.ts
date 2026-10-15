import { ref } from 'vue'
import { defineStore } from 'pinia'
import { matrixPatterns, normalizeGrid } from '@/data/matrixPatterns'
import { isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '@/types/blocks'
import { evaluateOperation } from '@/services/operations'
import { useWorkspaceStore } from '@/stores/workspace'
import type { Block, FieldValue, FieldFunctionCall } from '@/types/blocks'

export const useSimulatorStore = defineStore('simulator', () => {
  const workspace = useWorkspaceStore()
  const running = ref(false)
  let evaluatingCalls = 0
  const potValue = ref(512)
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
        appendSerial(isFieldReference(f.msg) || isFieldOperation(f.msg) || isFieldParameterReference(f.msg) || isFieldFunctionCall(f.msg) ? String(readValue(f.msg)) : String(f.msg ?? '').replaceAll('{A0}', String(potValue.value)))
        break
      case 'servo_write':
        servoMoved.value = true
        servoAngle.value = Math.max(0, Math.min(180, readNumber(f.angle)))
        break
      case 'matrix_draw': {
        const patterns = Object.keys(matrixPatterns)
        const index = Math.max(0, Math.min(patterns.length - 1, Math.trunc(readNumber(f.pattern))))
        matrixName.value = isFieldReference(f.pattern) || isFieldOperation(f.pattern) || isFieldParameterReference(f.pattern) || isFieldFunctionCall(f.pattern) ? (patterns[index] ?? 'Vide') : String(f.pattern ?? 'Vide')
        matrix.value = [...(matrixPatterns[matrixName.value] ?? matrixPatterns.Vide!)]
        break
      }
      case 'matrix_custom':
        matrixName.value = String(f.name ?? 'MonMotif')
        matrix.value = normalizeGrid(f.grid)
        break
    }
  }
  return { executeValueCall, running, potValue, led13, led9, servoAngle, servoMoved, matrixName, matrix, serialLines, variables, constants, pushParams, popParams, reset, appendSerial, clearSerial, readValue, readNumber, matchesCondition, execute }
})
