import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { blockDefinitions } from '@/data/blocks'
import { createExample } from '@/data/examples'
import { cloneExpression, expressionAt, replaceExpression, referencesIn, isOperationKey, newOperation } from '@/services/operations'
import { isFieldOperation, isFieldReference } from '@/types/blocks'
import type { ExpressionSide } from '@/types/blocks'
import type { Block, BlockFields, BlockKey, ExampleKey, FieldValue, FieldReference } from '@/types/blocks'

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

export const useWorkspaceStore = defineStore('workspace', () => {
  const blocks = ref<Block[]>([])
  const blockCount = computed(() => countTree(blocks.value))
  const findBlock = (id: string) => findInTree(blocks.value, id)

  function getTarget(parentId: string | null): Block[] | null {
    if (parentId === null) return blocks.value
    const parent = findBlock(parentId)
    return parent && blockDefinitions[parent.key].type === 'container' ? parent.children : null
  }

  function addBlock(key: BlockKey, initialValues: BlockFields = {}, parentId: string | null = null, index = -1): string | null {
    const target = getTarget(parentId)
    if (!target || !blockDefinitions[key] || (parentId !== null && (key === 'setup' || key === 'loop'))) return null
    const position = index < 0 || index > target.length ? target.length : index
    if (!canInsert(target, position, key)) return null
    const id = `b_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
    const block: Block = { id, key, parentId, fields: defaultFields(key, initialValues), children: [] }
    target.splice(position, 0, block)
    return id
  }

  function removeBlock(id: string): boolean {
    function remove(list: Block[]): boolean {
      const i = list.findIndex(b => b.id === id)
      if (i >= 0) {
        let total = 1
        if (list[i]?.key === 'if') {
          while (list[i + total]?.key === 'else_if') total++
          if (list[i + total]?.key === 'else') total++
        }
        list.splice(i, total)
        return true
      }
      return list.some(b => remove(b.children))
    }
    return remove(blocks.value)
  }

  function moveBlock(id: string, parentId: string | null = null, index = -1): boolean {
    const block = findBlock(id)
    if (!block || id === parentId ||
      (parentId !== null && (block.key === 'setup' || block.key === 'loop' || contains(block, parentId)))) return false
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
    source.splice(sourceIndex, 1)
    block.parentId = parentId
    destination.splice(adjusted, 0, block)
    return true
  }

  /** Named declarations are inferred from initialization blocks anywhere in the program tree. */
  function declaredSymbols(symbol: 'variable' | 'constant'): string[] {
    const names = new Set<string>()
    function collect(list: Block[]) {
      for (const block of list) {
        if (block.key === symbol && block.fields.mode === 'init') {
          const name = String(block.fields.name ?? '').trim()
          if (name) names.add(name)
        }
        collect(block.children)
      }
    }
    collect(blocks.value)
    return [...names]
  }

  function validExpression(value: FieldValue | undefined, depth = 0): boolean {
    if (depth > 8 || value === undefined) return false
    if (isFieldReference(value)) return value.mode === 'use' &&
      (value.symbol === 'variable' || value.symbol === 'constant') &&
      declaredSymbols(value.symbol).includes(value.name)
    if (isFieldOperation(value)) return ['+', '-', '*', '/', '%'].includes(value.operator) &&
      validExpression(value.left, depth + 1) && validExpression(value.right, depth + 1)
    return typeof value === 'number' ? Number.isFinite(value) : typeof value === 'string'
  }

  /** Update a normal field or an operand nested inside a dropped arithmetic expression. */
  function setExpressionValue(
    id: string, fieldName: string, path: readonly ExpressionSide[], next: FieldValue,
  ): boolean {
    if (path.length > 8 || !validExpression(next)) return false
    const block = findBlock(id)
    const field = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === fieldName)
    if (!block || !field || field.type === 'matrix_grid' ||
      ['name', 'mode', 'dataType', 'operator'].includes(fieldName)) return false
    const root = block.fields[fieldName]
    if (root === undefined || (path.length && expressionAt(root, path) === undefined)) return false
    const replacement = replaceExpression(root, path, next)
    if (!validExpression(replacement)) return false
    block.fields[fieldName] = replacement
    return true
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
    if (!block || !blockDefinitions[block.key].fields?.some(field => field.name === name)) return false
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
    if (isFieldReference(value) || isFieldOperation(value)) {
      if (!validExpression(value)) return false
    }
    block.fields[name] = cloneValue(value)
    return true
  }
  /** Expression slots hold a copy of the identifier, never a movable statement block. */
  function setFieldReference(id: string, name: string, symbol: 'variable' | 'constant', identifier: string, path: readonly ExpressionSide[] = []): boolean {
    const block = findBlock(id)
    const field = blockDefinitions[block?.key ?? 'setup'].fields?.find(f => f.name === name)
    if (!block || !field || field.type === 'matrix_grid' ||
      ['name', 'mode', 'dataType', 'operator'].includes(name)) return false
    const names = declaredSymbols(symbol)
    if (!names.length) return false
    const ref: FieldReference = { kind: 'reference', symbol, mode: 'use',
      name: names.includes(identifier) ? identifier : names[0]! }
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
  function clearWorkspace(): void { blocks.value = [] }
  function loadExample(key: ExampleKey): void { blocks.value = createExample(key) }
  return { blocks, blockCount, findBlock, declaredSymbols, addBlock, removeBlock, moveBlock, updateField, setFieldReference, setExpressionValue, setOperationField, togglePixel, clearGrid, clearWorkspace, loadExample }
})
