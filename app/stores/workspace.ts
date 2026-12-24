import { activeProgram, canToggleBlock } from '~/services/activeProgram'
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { blockDefinitions } from '#shared/data/blocks'
import { createExample } from '#shared/data/examples'
import { cloneExpression, expressionAt, replaceExpression, isOperationKey, newOperation } from '~/services/operations'
import { isFieldBuiltin, isFieldFunctionCall, isFieldOperation, isFieldParameterReference, isFieldReference } from '#shared/types/blocks'
import { parameterTypes } from '#shared/types/blocks'
import { isValidCppParameterName } from '~/services/parameterIdentifiers'
import { builtinType, isValueBlockKey } from '~/services/builtins'
import { acceptsLiteralForType, isArithmeticType, isIntegralType, normalizeValueType } from '~/services/valueTypes'
import type { DragPayload, ExpressionSide, FieldParameterReference, FunctionParameter, ParameterDataType } from '#shared/types/blocks'
import type { Block, BlockFields, BlockKey, ExampleKey, FieldValue, FieldReference, FieldFunctionCall, FieldBuiltin } from '#shared/types/blocks'

function findInTree(tree: Block[], id: string): Block | undefined {
  for (const block of tree) {
    if (block.id === id) return block
    const found = findInTree(block.children, id)
    if (found) return found
  }
}
function contains(block: Block, descendantId: string): boolean {
  return block.children.some(child => child.id === descendantId || contains(child, descendantId))
}
function validSequence(list: Block[]): boolean {
  return list.every((block, i) => {
    const prev = list[i - 1]?.key
    if (block.key === 'else_if' && prev !== 'if' && prev !== 'else_if') return false
    if (block.key === 'else' && prev !== 'if' && prev !== 'else_if') return false
    return validSequence(block.children)
  })
}
function canInsert(list: Block[], index: number, key: BlockKey): boolean {
  const left = list[index - 1]?.key
  const right = list[index]?.key
  // Keep a chain contiguous, while allowing an arbitrary number of adjacent else-if branches.
  if ((left === 'if' || left === 'else_if') && (right === 'else_if' || right === 'else') && key !== 'else_if') return false
  const candidate = [...list]
  candidate.splice(index, 0, { id: '__probe', key, parentId: null, fields: {}, children: [] })
  return validSequence(candidate)
}
function countTree(blocks: Block[]): number {
  return blocks.reduce((total, block) => total + 1 + countTree(block.children), 0)
}
function cloneValue(value: FieldValue): FieldValue {
  return cloneExpression(value)
}
function defaultFields(key: BlockKey, initial: BlockFields): BlockFields {
  const fields: BlockFields = {}
  for (const field of blockDefinitions[key].fields ?? []) {
    const value = initial[field.name] ?? field.default ?? field.options?.[0] ?? ''
    fields[field.name] = cloneValue(value)
  }
  return fields
}

export function createWorkspace() {
  const blocks = ref<Block[]>([])
  const activeBlocks = computed(() => activeProgram(blocks.value))
  function toggleBlock(id: string): boolean {
    const block = findBlock(id)
    if (!block || !canToggleBlock(block)) return false
    if (block.disabled) delete block.disabled
    else block.disabled = true
    return true
  }
  const blockCount = computed(() => countTree(blocks.value))
  const activeFunctionId = ref<string | null>(null)
  const functions = computed(() => blocks.value.filter(b => b.key === 'function_def'))
  const findBlock = (id: string) => findInTree(blocks.value, id)

  /** Central invariant shared by palette, modal, mouse drag/drop and touch insertion. */
  function canNest(parentId: string | null, key: BlockKey): boolean {
    const parent = parentId ? findBlock(parentId) : undefined
    if (key === 'state_branch') return parent?.key === 'state_machine'
    if (key === 'switch_branch') return parent?.key === 'switch_control'
    if (parent?.key === 'switch_control' || parent?.key === 'state_machine') return false
    return true
  }

  function getTarget(parentId: string | null): Block[] | null {
    if (parentId === null) return blocks.value
    const parent = findBlock(parentId)
    return parent && blockDefinitions[parent.key].type === 'container' ? parent.children : null
  }

  function functionParameters(functionId: string): FunctionParameter[] {
    const fn = findBlock(functionId)
    if (fn?.key !== 'function_def') return []
    return fn.children.filter(child => child.key === 'param' && child.fields.usage !== 'use').map(p => ({
      id: p.id,
      name: String(p.fields.name ?? 'parametre'),
      dataType: (parameterTypes.includes(p.fields.dataType as FunctionParameter['dataType']) ? p.fields.dataType : 'int') as FunctionParameter['dataType'],
    }))
  }
  function functionReturnType(functionId: string): ParameterDataType | null {
    const fn = findBlock(functionId)
    return fn?.key === 'function_def' ? normalizeValueType(fn.fields.returnType, 'float') : null
  }
  function matchingFunctions(type: ParameterDataType | null): Block[] {
    return functions.value.filter(fn => type === null || functionReturnType(fn.id) === type)
  }
  function parameterType(functionId: string, parameterId: string): ParameterDataType | null {
    return functionParameters(functionId).find(p => p.id === parameterId)?.dataType ?? null
  }
  function containingFunction(blockId: string): string | null {
    let current = findBlock(blockId)
    while (current) {
      if (current.key === 'function_def') return current.id
      current = current.parentId ? findBlock(current.parentId) : undefined
    }
    return null
  }
  function uniqueFunctionName(text: string, exclude?: string): string {
    const base = (text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9_]/g, '_') || 'maFonction').replace(/^[^A-Za-z_]/, 'fn_')
    const used = new Set(functions.value.filter(fn => fn.id !== exclude).map(fn => String(fn.fields.name).toLowerCase()))
    let name = base, n = 2
    while (used.has(name.toLowerCase()) || ['setup','loop'].includes(name.toLowerCase())) name = `${base}_${n++}`
    return name
  }
  function createFunction(): string {
    const id = addBlock('function_def', {name: uniqueFunctionName('fonction')}) ?? ''
    if (id) activeFunctionId.value = id
    return id
  }
  function renameFunction(id: string, name: string): boolean {
    const fn = findBlock(id)
    if (fn?.key !== 'function_def' || !name.trim()) return false
    fn.fields.name = uniqueFunctionName(name, id)
    return true
  }
  function selectFunction(id: string | null): boolean {
    if (id !== null && findBlock(id)?.key !== 'function_def') return false
    activeFunctionId.value = id
    return true
  }
  function deleteFunction(id: string): boolean {
    if (findBlock(id)?.key !== 'function_def') return false
    return removeBlock(id)
  }
  function syncCallArguments(functionId: string): void {
    const parameters = functionParameters(functionId)
    function syncValue(value: FieldValue): FieldValue {
      if (isFieldOperation(value)) return {
        ...value, left: syncValue(value.left), right: syncValue(value.right),
      }
      if (isFieldBuiltin(value)) return { ...value, args: Object.fromEntries(
        Object.entries(value.args).map(([key, arg]) => [key, syncValue(arg)])) }
      if (isFieldFunctionCall(value)) {
        const matches = value.functionId === functionId
        const keys = matches ? parameters.map(p => `arg_${p.id}`) : Object.keys(value.args)
        return { ...value, args: Object.fromEntries(keys.map(key =>
          [key, syncValue(value.args[key] ?? 0)])) }
      }
      return value
    }
    function scan(list: Block[]) {
      for (const block of list) {
        if (block.key === 'function_call' && block.fields.functionId === functionId) {
          const next: BlockFields = { functionId }
          for (const param of parameters) next[`arg_${param.id}`] = cloneValue(block.fields[`arg_${param.id}`] ?? 0)
          block.fields = next
        }
        for (const [name,value] of Object.entries(block.fields)) {
          block.fields[name] = syncValue(value)
        }
        scan(block.children)
      }
    }
    scan(blocks.value)
  }

  // Snap previews and real insertions share structural checks. Probing must
  // never create a temporary block, change a signature or record history.
  function insertion(key: BlockKey, parentId: string | null, index: number) {
    const target = getTarget(parentId)
    if (!target || !blockDefinitions[key] || (parentId !== null && (key === 'setup' || key === 'loop' || key === 'function_def'))) return null
    if (!canNest(parentId, key)) return null
    const paramParent = parentId ? findBlock(parentId) : undefined
    const paramFunction = parentId ? containingFunction(parentId) : null
    const paramDefinition = key === 'param' && paramParent?.key === 'function_def'
    if (key === 'param' && (!paramFunction || (!paramDefinition && !functionParameters(paramFunction).length))) return null
    if (key === 'function_call' && !functions.value.length) return null
    if (key === 'function_return' && (!parentId || !containingFunction(parentId))) return null
    const position = index < 0 || index > target.length ? target.length : index
    if (!canInsert(target, position, key)) return null
    return { target, position, paramFunction, paramDefinition }
  }

  function addBlock(key: BlockKey, initialValues: BlockFields = {}, parentId: string | null = null, index = -1): string | null {
    const plan = insertion(key, parentId, index)
    if (!plan) return null
    const { target, position, paramFunction, paramDefinition } = plan
    const id = `b_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
    const fields = defaultFields(key, initialValues)
    // Constants historically start at 10; a new bool declaration must start at a valid 0.
    if ((key === 'variable' || key === 'constant') && fields.dataType === 'bool' && initialValues.value === undefined) {
      fields.value = 0
    }
    if (key === 'function_call') {
      const functionId = String(initialValues.functionId ?? functions.value[0]?.id ?? '')
      if (!functions.value.some(fn => fn.id === functionId)) return null
      fields.functionId = functionId
      for (const p of functionParameters(functionId)) fields[`arg_${p.id}`] = cloneValue(initialValues[`arg_${p.id}`] ?? 0)
    }
    if (key === 'param') {
      if (paramDefinition) {
        const existing = new Set(functionParameters(parentId!).map(p => p.name))
        const requested = String(initialValues.name ?? 'parametre').trim()
        // A blueprint name must be a legal C++ identifier because codegen emits it verbatim.
        const original = isValidCppParameterName(requested) ? requested : 'parametre'
        let name = original, n = 2
        while (existing.has(name)) name = `${original}_${n++}`
        fields.name = name
        fields.dataType = parameterTypes.includes(fields.dataType as FunctionParameter['dataType']) ? String(fields.dataType) : 'int'
      } else {
        const available = functionParameters(paramFunction!)
        fields.usage = 'use'
        const chosen = String(initialValues.parameterId ?? '')
        fields.parameterId = available.find(p => p.id === chosen)?.id ?? available[0]!.id
        delete fields.name
        delete fields.dataType
      }
    }
    const block: Block = { id, key, parentId, fields, children: [] }
    target.splice(position, 0, block)
    // A new parameter extends every existing call signature before type validation.
    if (paramDefinition && parentId) syncCallArguments(parentId)
    if (!allTypedValuesValid()) {
      target.splice(position, 1)
      if (paramDefinition && parentId) syncCallArguments(parentId)
      return null
    }
    return id
  }

  function removeBlock(id: string): boolean {
    function remove(list: Block[]): boolean {
      const i = list.findIndex(b => b.id === id)
      if (i >= 0) {
        const removed = list[i]!
        let total = 1
        if (list[i]?.key === 'if') {
          while (list[i + total]?.key === 'else_if') total++
          if (list[i + total]?.key === 'else') total++
        }
        list.splice(i, total)
        if (removed.key === 'param' && removed.fields.usage !== 'use' && removed.parentId) syncCallArguments(removed.parentId)
        if (removed.key === 'function_def') {
          if (activeFunctionId.value === removed.id) activeFunctionId.value = null
          function eraseCalls(items: Block[]) {
            for (let j = items.length - 1; j >= 0; j--) {
              if (items[j]?.key === 'function_call' && items[j]?.fields.functionId === removed.id) items.splice(j, 1)
              else eraseCalls(items[j]!.children)
            }
          }
          eraseCalls(blocks.value)
          function clearDeletedCalls(value: FieldValue): FieldValue {
            if (isFieldOperation(value)) return { ...value,
              left: clearDeletedCalls(value.left), right: clearDeletedCalls(value.right) }
            if (isFieldBuiltin(value)) return { ...value, args: Object.fromEntries(
              Object.entries(value.args).map(([key, arg]) => [key, clearDeletedCalls(arg)])) }
            if (isFieldFunctionCall(value)) {
              if (value.functionId === removed.id) return 0
              return { ...value, args: Object.fromEntries(Object.entries(value.args)
                .map(([key,arg]) => [key, clearDeletedCalls(arg)])) }
            }
            return value
          }
          function clearExpressions(items: Block[]) {
            for(const item of items) {
              for(const [name,value] of Object.entries(item.fields)) {
                item.fields[name] = clearDeletedCalls(value)
              }
              clearExpressions(item.children)
            }
          }
          clearExpressions(blocks.value)
        }
        return true
      }
      return list.some(b => remove(b.children))
    }
    return remove(blocks.value)
  }

  // A moved container carries its descendants. Check local references against
  // the proposed ancestors, including loops travelling with the container.
  function preservesScope(block: Block, parentId: string | null): boolean {
    const ancestors = new Set<string>()
    for (let id = parentId; id; id = findBlock(id)?.parentId ?? null) ancestors.add(id)
    function inScope(value: FieldValue): boolean {
      if (isFieldParameterReference(value)) return ancestors.has(value.functionId)
      if (isFieldOperation(value)) return inScope(value.left) && inScope(value.right)
      if (isFieldBuiltin(value) && value.key === 'for_counter') return ancestors.has(String(value.args.loopId))
      if (isFieldBuiltin(value) || isFieldFunctionCall(value)) return Object.values(value.args).every(inScope)
      return true
    }
    function visit(item: Block): boolean {
      if (item.key === 'function_return' || item.key === 'param') {
        const owner = containingFunction(item.id)
        if (!owner || !ancestors.has(owner)) return false
      }
      if (!Object.values(item.fields).every(inScope)) return false
      ancestors.add(item.id)
      const valid = item.children.every(visit)
      ancestors.delete(item.id)
      return valid
    }
    return visit(block)
  }

  function relocation(id: string, parentId: string | null, index: number) {
    const block = findBlock(id)
    if (!block || block.key === 'function_def' || block.key === 'param' || id === parentId ||
      (parentId !== null && (block.key === 'setup' || block.key === 'loop' || contains(block, parentId)))) return false
    if (!canNest(parentId, block.key)) return false
    if (block.parentId !== parentId && !preservesScope(block, parentId)) return false
    const destination = getTarget(parentId)
    const source = getTarget(block.parentId)
    if (!destination || !source) return false
    const sourceIndex = source.findIndex(item => item.id === id)
    if (sourceIndex < 0) return false
    const indexBefore = index < 0 || index > destination.length ? destination.length : index
    if (source === destination && (indexBefore === sourceIndex || indexBefore === sourceIndex + 1)) return true
    const left = destination[indexBefore - 1]?.key
    const right = destination[indexBefore]?.key
    if ((left === 'if' || left === 'else_if') && (right === 'else_if' || right === 'else') && block.key !== 'else_if') return false
    const without = source.filter(b => b.id !== id)
    if (!validSequence(without)) return false
    const adjusted = source === destination && indexBefore > sourceIndex ? indexBefore - 1 : indexBefore
    const target = source === destination ? without : destination
    if (!canInsert(target, adjusted, block.key)) return false
    return { source, destination, sourceIndex, adjusted, block }
  }

  function canDropBlock(payload: DragPayload, parentId: string | null, index = -1): boolean {
    if (payload.action === 'add') return !!insertion(payload.key, parentId, index)
    // A move to the same position is an accepted no-op, not an attraction point.
    return typeof relocation(payload.id, parentId, index) === 'object'
  }

  function moveBlock(id: string, parentId: string | null = null, index = -1): boolean {
    const plan = relocation(id, parentId, index)
    if (typeof plan === 'boolean') return plan
    const { source, destination, sourceIndex, adjusted, block } = plan
    source.splice(sourceIndex, 1)
    block.parentId = parentId
    destination.splice(adjusted, 0, block)
    return true
  }

  /** Names are typed at their declaration; assignment/usage cannot invent a new type. */
  function symbolDeclarations(symbol: 'variable' | 'constant'): { name: string; dataType: ParameterDataType }[] {
    const names = new Map<string, ParameterDataType>()
    function collect(list: Block[]) {
      for (const block of list) {
        if (block.key === symbol && block.fields.mode === 'init') {
          const name = String(block.fields.name ?? '').trim()
          if (name && !names.has(name)) names.set(name, normalizeValueType(block.fields.dataType))
        }
        collect(block.children)
      }
    }
    collect(blocks.value)
    return [...names].map(([name, dataType]) => ({ name, dataType }))
  }
  function declaredSymbols(symbol: 'variable' | 'constant', expected: ParameterDataType | null = null): string[] {
    return symbolDeclarations(symbol).filter(item => expected === null || item.dataType === expected).map(item => item.name)
  }
  function expectedValueType(id: string, fieldName: string, path: readonly ExpressionSide[] = []): ParameterDataType | null {
    const block = findBlock(id)
    if (!block) return null
    let type: ParameterDataType | null = null
    if ((block.key === 'variable' || block.key === 'constant') && fieldName === 'value') {
      const declaration = block.fields.mode === 'init'
        ? normalizeValueType(block.fields.dataType)
        : symbolDeclarations(block.key).find(item => item.name === block.fields.name)?.dataType
      type = declaration ?? null
    } else if (block.key === 'function_return' && fieldName === 'value') {
      const owner = containingFunction(id)
      type = owner ? functionReturnType(owner) : null
    } else if (block.key === 'function_call' && fieldName.startsWith('arg_')) {
      type = parameterType(String(block.fields.functionId ?? ''), fieldName.slice(4))
    } else if (block.key === 'while_loop' && fieldName === 'condition') {
      type = 'bool'
    } else if (block.key === 'type_converter' && fieldName === 'value') {
      type = null
    } else if (block.key === 'state_transition' && fieldName === 'state') {
      type = 'long'
    } else if (block.key === 'bitwise_logic' && (fieldName === 'left' || fieldName === 'right')) {
      type = 'unsigned long'
    } else if (block.key === 'bit_manipulation' && fieldName === 'value') {
      type = 'unsigned long'
    } else if (block.key === 'op_logic' && (fieldName === 'left' || fieldName === 'right')) {
      type = 'bool'
    } else if ((block.key === 'time_millis' || block.key === 'time_micros') && fieldName === 'from') {
      type = 'unsigned long'
    }
    let value: FieldValue | undefined = block.fields[fieldName]
    for (const side of path) {
      if (isFieldOperation(value) && (side === 'left' || side === 'right')) {
        value = value[side]
      } else if (isFieldFunctionCall(value) && side.startsWith('arg_')) {
        type = parameterType(value.functionId, side.slice(4))
        value = value.args[side]
      } else if (isFieldBuiltin(value) && side.startsWith('builtin_')) {
        const name = side.slice(8)
        type = value.key === 'bitwise_logic' && (name === 'left' || name === 'right') || value.key === 'bit_manipulation' && name === 'value'
          ? 'unsigned long' : value.key === 'op_logic' && (name === 'left' || name === 'right') ? 'bool'
          : (value.key === 'time_millis' || value.key === 'time_micros') && name === 'from' ? 'unsigned long' : null
        value = value.args[name]
      } else {
        return null
      }
    }
    return type
  }
  /** Infer the type of a source block, not of an untyped number literal. */
  function expressionSourceType(value: FieldValue | undefined, depth = 0): ParameterDataType | null {
    if (depth > 8 || value === undefined) return null
    if (isFieldReference(value)) {
      return symbolDeclarations(value.symbol).find(item => item.name === value.name)?.dataType ?? null
    }
    if (isFieldParameterReference(value)) return parameterType(value.functionId, value.parameterId)
    if (isFieldFunctionCall(value)) return functionReturnType(value.functionId)
    if (isFieldBuiltin(value)) return builtinType(value)
    if (isFieldOperation(value)) {
      const left = expressionSourceType(value.left, depth + 1)
      const right = expressionSourceType(value.right, depth + 1)
      return left && right && left !== right ? null : (left ?? right)
    }
    return null
  }
  /** For comparison literals, the opposite typed operand determines the editor. */
  function inputValueType(
    id: string, fieldName: string, path: readonly ExpressionSide[] = [],
  ): ParameterDataType | null {
    const declared = expectedValueType(id, fieldName, path)
    if (declared) return declared
    const block = findBlock(id)
    if (!block || (block.key !== 'if' && block.key !== 'else_if' && block.key !== 'op_compare' && !isOperationKey(block.key)) ||
      (fieldName !== 'left' && fieldName !== 'right')) return null
    return expressionSourceType(block.fields[fieldName === 'left' ? 'right' : 'left'])
  }
  function compatibleValue(value: FieldValue, expected: ParameterDataType, ownerId: string, depth = 0): boolean {
    if (depth > 8) return false
    if (isFieldReference(value)) {
      return symbolDeclarations(value.symbol).some(item => item.name === value.name && item.dataType === expected)
    }
    if (isFieldParameterReference(value)) {
      return containingFunction(ownerId) === value.functionId &&
        parameterType(value.functionId, value.parameterId) === expected
    }
    if (isFieldFunctionCall(value)) {
      return functionReturnType(value.functionId) === expected && validExpression(value, depth + 1, ownerId)
    }
    if (isFieldBuiltin(value)) {
      // The result of | and & is unsigned long, but it is assignable to an Arduino
      // integer variable (including the default int). Keep all other builtin
      // result types and all symbol/parameter references strictly typed.
      const assignable = builtinType(value) === expected ||
        (value.key === 'bitwise_logic' && isIntegralType(expected))
      return assignable && validExpression(value, depth + 1, ownerId)
    }
    if (isFieldOperation(value)) {
      return isArithmeticType(expected) &&
        compatibleValue(value.left, expected, ownerId, depth + 1) &&
        compatibleValue(value.right, expected, ownerId, depth + 1)
    }
    return acceptsLiteralForType(value, expected)
  }
  /** Check both the value's destination type and each nested function argument's type. */
  function allTypedValuesValid(): boolean {
    function inspect(items: Block[]): boolean {
      for (const block of items) {
        for (const [fieldName, value] of Object.entries(block.fields)) {
          if (['name','mode','dataType','returnType','parameterId','functionId','operator','grid','pin','loopId'].includes(fieldName)) continue
          const type = expectedValueType(block.id, fieldName)
          if (!validExpression(value, 0, block.id)) return false
          if (type && !compatibleValue(value, type, block.id)) return false
        }
        if (!inspect(block.children)) return false
      }
      return true
    }
    return inspect(blocks.value)
  }

  function matchingFunctionsForField(id: string, fieldName: string, path: readonly ExpressionSide[] = []): Block[] {
    return matchingFunctions(expectedValueType(id, fieldName, path))
  }
  function matchingSymbolsForField(symbol: 'variable' | 'constant', id: string, fieldName: string,
    path: readonly ExpressionSide[] = []): string[] {
    return declaredSymbols(symbol, expectedValueType(id, fieldName, path))
  }
  function matchingParametersForField(id: string, fieldName: string, path: readonly ExpressionSide[] = []): FunctionParameter[] {
    const owner = containingFunction(id)
    const expected = expectedValueType(id, fieldName, path)
    return owner ? functionParameters(owner).filter(p => expected === null || p.dataType === expected) : []
  }
  function makeFunctionValue(functionId: string, previous?: FieldFunctionCall | null): FieldFunctionCall | null {
    if (!functions.value.some(fn => fn.id === functionId)) return null
    const args: Record<string, FieldValue> = {}
    for (const param of functionParameters(functionId)) {
      const key = `arg_${param.id}`
      args[key] = cloneValue(previous?.functionId === functionId ? previous.args[key] ?? 0 : 0)
    }
    return { kind: 'function', functionId, args }
  }

  function functionValueForField(id: string, fieldName: string, path: readonly ExpressionSide[],
    functionId: string, sourceId?: string): FieldFunctionCall | null {
    const source = sourceId ? findBlock(sourceId) : undefined
    const previous: FieldFunctionCall | undefined = source?.key === 'function_call'
      ? { kind: 'function', functionId: String(source.fields.functionId ?? ''),
          args: Object.fromEntries(Object.entries(source.fields).filter(([key]) => key.startsWith('arg_'))) }
      : undefined
    if (!matchingFunctionsForField(id, fieldName, path).some(fn => fn.id === functionId)) return null
    return makeFunctionValue(functionId, previous)
  }
  function setFunctionValue(id: string, fieldName: string, path: readonly ExpressionSide[],
    functionId: string, sourceId?: string): boolean {
    const expr = functionValueForField(id, fieldName, path, functionId, sourceId)
    return expr ? setExpressionValue(id, fieldName, path, expr) : false
  }

  function validExpression(value: FieldValue | undefined, depth = 0, ownerId?: string): boolean {
    if (depth > 8 || value === undefined) return false
    if (isFieldParameterReference(value)) return functionParameters(value.functionId)
      .some(p => p.id === value.parameterId)
    if (isFieldReference(value)) return value.mode === 'use' &&
      (value.symbol === 'variable' || value.symbol === 'constant') &&
      declaredSymbols(value.symbol).includes(value.name)
    if (isFieldBuiltin(value)) {
      if (value.key === 'for_counter') {
        const loop = findBlock(String(value.args.loopId ?? ''))
        if (!loop || loop.key !== 'for_loop' || !ownerId) return false
        let cursor = findBlock(ownerId)
        while (cursor?.parentId) {
          if (cursor.parentId === loop.id) return true
          cursor = findBlock(cursor.parentId)
        }
        return false
      }
      if (!isValueBlockKey(value.key)) return false
      const definitions = blockDefinitions[value.key].fields ?? []
      if (Object.keys(value.args).some(name => !definitions.some(f => f.name === name))) return false
      for (const field of definitions) {
        const arg = value.args[field.name]
        if (arg === undefined) return false
        if (field.type === 'select') {
          if (!field.options?.includes(arg as string & number)) return false
        } else if (!validExpression(arg, depth + 1, ownerId)) return false
      }
      if (value.key === 'op_logic') {
        const inputs = value.args.mode === 'not' ? ['left'] : ['left', 'right']
        for (const field of inputs) {
          if (!compatibleValue(value.args[field]!, 'bool', ownerId ?? '', depth + 1)) return false
        }
      }
      if ((value.key === 'time_millis' || value.key === 'time_micros') && value.args.mode === 'elapsed' &&
        !compatibleValue(value.args.from!, 'unsigned long', ownerId ?? '', depth + 1)) return false
      if (value.key === 'array_data' && value.args.mode !== 'get') return false
      if (value.key === 'eeprom_memory' && value.args.mode !== 'read') return false
      if (value.key === 'i2c_bus' && value.args.mode !== 'read') return false
      if (value.key === 'op_compare') {
        const a = expressionSourceType(value.args.left)
        const b = expressionSourceType(value.args.right)
        if (a && b && a !== b) return false
      }
      return true
    }
    if (isFieldOperation(value)) return ['+', '-', '*', '/', '%'].includes(value.operator) &&
      validExpression(value.left, depth + 1, ownerId) && validExpression(value.right, depth + 1, ownerId)
    if (isFieldFunctionCall(value)) {
      if (!functions.value.some(fn => fn.id === value.functionId)) return false
      const keys = functionParameters(value.functionId).map(p => `arg_${p.id}`)
      return Object.keys(value.args).every(key => keys.includes(key)) &&
        keys.every(key => {
          const arg = value.args[key]
          const expected = parameterType(value.functionId, key.slice(4))
          return arg !== undefined && expected !== null &&
            validExpression(arg, depth + 1, ownerId) &&
            compatibleValue(arg, expected, ownerId ?? '', depth + 1)
        })
    }
    return typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string'
  }

  /** Validate the entire expression, including scope and enclosing operands, without writing it. */
  function expressionChange(
    id: string, fieldName: string, path: readonly ExpressionSide[], next: FieldValue,
  ) {
    if (path.length > 8 || !validExpression(next, 0, id)) return false
    const block = findBlock(id)
    const field = block?.key === 'function_call' && fieldName.startsWith('arg_') &&
      functionParameters(String(block.fields.functionId)).some(p => `arg_${p.id}` === fieldName)
      ? {name: fieldName, type: 'number'} as const
      : blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === fieldName)
    if (!block || !field || field.type === 'matrix_grid' ||
      ['name', 'mode', 'dataType', 'operator', 'functionId'].includes(fieldName)) return false
    const root = block.fields[fieldName]
    if (root === undefined || (path.length && expressionAt(root, path) === undefined)) return false
    const replacement = replaceExpression(root, path, next)
    if (!validExpression(replacement, 0, id)) return false
    const expected = expectedValueType(id, fieldName)
    if (expected && !compatibleValue(replacement, expected, id)) return false
    function validScope(value: FieldValue): boolean {
      if (isFieldParameterReference(value)) return containingFunction(id) === value.functionId
      if (isFieldOperation(value)) return validScope(value.left) && validScope(value.right)
      if (isFieldBuiltin(value)) return Object.values(value.args).every(validScope)
      if (isFieldFunctionCall(value)) return Object.values(value.args).every(validScope)
      return true
    }
    if (!validScope(replacement)) return false
    return { block, replacement }
  }
  function canSetExpressionValue(id: string, fieldName: string, path: readonly ExpressionSide[], next: FieldValue): boolean {
    return !!expressionChange(id, fieldName, path, next)
  }
  function setExpressionValue(id: string, fieldName: string, path: readonly ExpressionSide[], next: FieldValue): boolean {
    const change = expressionChange(id, fieldName, path, next)
    if (!change) return false
    change.block.fields[fieldName] = change.replacement
    return true
  }

  function setBuiltinField(id: string, fieldName: string, path: readonly ExpressionSide[],
    value: FieldBuiltin): boolean {
    return setExpressionValue(id, fieldName, path, value)
  }
  function setOperationField(
    id: string, fieldName: string, path: readonly ExpressionSide[],
    key: string, left: FieldValue = 0, right: FieldValue = 1,
  ): boolean {
    if (!isOperationKey(key)) return false
    return setExpressionValue(id, fieldName, path, newOperation(key, left, right))
  }

  function updateField(id: string, name: string, value: FieldValue): boolean {
    const block = findBlock(id)
    if (!block || !(blockDefinitions[block.key].fields?.some(field => field.name === name) ||
      (block.key === 'function_call' && functionParameters(String(block.fields.functionId)).some(p => `arg_${p.id}` === name)) ||
      (block.key === 'param' && block.fields.usage === 'use' && name === 'parameterId'))) return false
    if (block.key === 'param' && block.fields.usage === 'use' && name === 'parameterId') {
      const owner = containingFunction(id)
      if (!owner || !functionParameters(owner).some(p => p.id === value)) return false
      block.fields.parameterId = String(value)
      return true
    }
    if (block.key === 'param' && block.fields.usage !== 'use' && (name === 'name' || name === 'dataType')) {
      const owner = containingFunction(id)
      if (!owner) return false
      if (name === 'dataType' && !parameterTypes.includes(value as FunctionParameter['dataType'])) return false
      if (name === 'name') {
        const proposed = String(value).trim()
        if (!isValidCppParameterName(proposed) ||
          functionParameters(owner).some(p => p.id !== id && p.name === proposed)) return false
      }
      const previous = block.fields[name]
      block.fields[name] = cloneValue(value)
      if (!allTypedValuesValid()) { block.fields[name] = previous!; return false }
      syncCallArguments(owner)
      return true
    }
    if (block.key === 'function_def' && name === 'name') return renameFunction(id, String(value))
    if (block.key === 'function_def' && name === 'returnType') {
      if (!parameterTypes.includes(value as ParameterDataType)) return false
      const previous = block.fields.returnType
      block.fields.returnType = value
      if (!allTypedValuesValid()) { block.fields.returnType = previous!; return false }
      return true
    }
    if (block.key === 'function_call' && name === 'functionId') {
      if (!functions.value.some(fn => fn.id === value)) return false
      const params = functionParameters(String(value))
      const next: BlockFields = { functionId: value }
      for (const p of params) next[`arg_${p.id}`] = cloneValue(block.fields[`arg_${p.id}`] ?? 0)
      block.fields = next
      return true
    }
    if (block.key === 'variable' || block.key === 'constant') {
      // Assignment, like usage, must reference an existing declaration of a variable.
      const selectingDeclaredSymbol = value === 'use' ||
        (block.key === 'variable' && value === 'assign')
      if (name === 'mode' && selectingDeclaredSymbol) {
        // Switch modes before collecting declarations to exclude the current initialization.
        block.fields.mode = value
        const available = declaredSymbols(block.key)
        const current = String(block.fields.name ?? '')
        block.fields.name = available.includes(current) ? current : (available[0] ?? '')
        return true
      }
      if (name === 'name' &&
        (block.fields.mode === 'use' || (block.key === 'variable' && block.fields.mode === 'assign')) &&
        !declaredSymbols(block.key).includes(String(value))) return false
    }
    if (name === 'dataType' && (block.key === 'variable' || block.key === 'constant')) {
      if (!parameterTypes.includes(value as ParameterDataType)) return false
      const previous = block.fields.dataType
      const previousValue = block.fields.value
      block.fields.dataType = value
      // The default constant literal is 10; switching to bool must remain possible.
      if (value === 'bool' && block.fields.mode === 'init' &&
        typeof previousValue === 'number' && previousValue !== 0 && previousValue !== 1) {
        block.fields.value = 0
      }
      if (!allTypedValuesValid()) {
        block.fields.dataType = previous!
        block.fields.value = previousValue!
        return false
      }
      return true
    }
    if (name === 'value' || (block.key === 'function_call' && name.startsWith('arg_'))) {
      return setExpressionValue(id, name, [], value)
    }
    if (isFieldReference(value) || isFieldOperation(value) || isFieldParameterReference(value) || isFieldFunctionCall(value) || isFieldBuiltin(value)) {
      if (!validExpression(value, 0, id)) return false
    }
    if (name === 'step' && block.key === 'for_loop' && typeof value === 'number' && value === 0) return false
    if (name === 'inMax' && block.key === 'op_map' && typeof value === 'number' &&
      value === block.fields.inMin) return false
    if (name === 'inMin' && block.key === 'op_map' && typeof value === 'number' &&
      value === block.fields.inMax) return false
    const previous = block.fields[name]
    block.fields[name] = cloneValue(value)
    if (!allTypedValuesValid()) { block.fields[name] = previous!; return false }
    if (block.disabled && !canToggleBlock(block)) delete block.disabled
    return true
  }
  function parameterValueForField(id: string, name: string, path: readonly ExpressionSide[], parameterId?: string): FieldParameterReference | null {
    const owner = containingFunction(id)
    if (!owner) return null
    const param = parameterId ? findBlock(parameterId) : undefined
    if (parameterId !== undefined && (param?.key !== 'param' || containingFunction(param.id) !== owner)) return null
    const declarationId = param?.fields.usage === 'use' ? String(param.fields.parameterId ?? '') : parameterId
    const params = matchingParametersForField(id, name, path)
    const chosen = declarationId === undefined ? params[0] : params.find(p => p.id === declarationId)
    return chosen ? { kind: 'parameter', functionId: owner, parameterId: chosen.id } : null
  }
  function setParameterReference(id: string, name: string, path: readonly ExpressionSide[], parameterId: string): boolean {
    return setCurrentParameterReference(id, name, path, parameterId)
  }
  function setCurrentParameterReference(id: string, name: string, path: readonly ExpressionSide[], parameterId?: string): boolean {
    const reference = parameterValueForField(id, name, path, parameterId)
    return !!reference && setExpressionValue(id, name, path, reference)
  }
  /** Expression slots hold a copy of the identifier, never a movable statement block. */
  function setFieldReference(id: string, name: string, symbol: 'variable' | 'constant', identifier: string, path: readonly ExpressionSide[] = []): boolean {
    const block = findBlock(id)
    const field = block?.key === 'function_call' && name.startsWith('arg_') &&
      functionParameters(String(block.fields.functionId)).some(p => `arg_${p.id}` === name)
      ? {name, type: 'number'} as const
      : blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === name)
    if (!block || !field || field.type === 'matrix_grid' ||
      ['name', 'mode', 'dataType', 'operator'].includes(name)) return false
    const names = matchingSymbolsForField(symbol, id, name, path)
    if (!names.length || !names.includes(identifier)) return false
    const ref: FieldReference = { kind: 'reference', symbol, mode: 'use', name: identifier }
    return setExpressionValue(id, name, path, ref)
  }
  function togglePixel(id: string, index: number): boolean {
    const block = findBlock(id)
    if (!block || block.key !== 'matrix_custom' || !Number.isInteger(index) || index < 0 || index >= 64) return false
    const grid = Array.isArray(block.fields.grid) ? [...block.fields.grid] : Array(64).fill(0)
    grid[index] = grid[index] === 1 ? 0 : 1
    block.fields.grid = grid
    return true
  }
  function clearGrid(id: string): boolean { return updateField(id, 'grid', Array(64).fill(0)) }
  function clearWorkspace(): void { blocks.value = []; activeFunctionId.value = null }
  function loadExample(key: ExampleKey): void { blocks.value = createExample(key); activeFunctionId.value = null }
  return { activeBlocks, canToggleBlock, toggleBlock, canDropBlock, canSetExpressionValue, functionValueForField, parameterValueForField,
    setBuiltinField, blocks, blockCount, activeFunctionId, functions, functionParameters, functionReturnType, matchingFunctions, matchingFunctionsForField, matchingParametersForField, matchingSymbolsForField, expectedValueType, inputValueType, containingFunction, createFunction, renameFunction, deleteFunction, selectFunction, syncCallArguments, findBlock, declaredSymbols, symbolDeclarations, addBlock, removeBlock, moveBlock, updateField, setFieldReference, setParameterReference, setCurrentParameterReference, setExpressionValue, setOperationField, makeFunctionValue, setFunctionValue, togglePixel, clearGrid, clearWorkspace, loadExample }
}

export const useWorkspaceStore = defineStore('workspace', createWorkspace)
