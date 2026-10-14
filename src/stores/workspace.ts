import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { blockDefinitions } from '@/data/blocks'
import { createExample } from '@/data/examples'
import type { Block, BlockFields, BlockKey, ExampleKey, FieldValue } from '@/types/blocks'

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
function countTree(blocks: Block[]): number {
  return blocks.reduce((total, block) => total + 1 + countTree(block.children), 0)
}
function cloneValue(value: FieldValue): FieldValue { return Array.isArray(value) ? [...value] : value }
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
    if (!target || !blockDefinitions[key] || (parentId !== null && blockDefinitions[key].type === 'container')) return null
    const id = `b_${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`
    const block: Block = { id, key, parentId, fields: defaultFields(key, initialValues), children: [] }
    if (index >= 0 && index <= target.length) target.splice(index, 0, block)
    else target.push(block)
    return id
  }

  function removeBlock(id: string): boolean {
    function remove(list: Block[]): boolean {
      const index = list.findIndex(item => item.id === id)
      if (index !== -1) { list.splice(index, 1); return true }
      return list.some(item => remove(item.children))
    }
    return remove(blocks.value)
  }

  function moveBlock(id: string, parentId: string | null = null, index = -1): boolean {
    const block = findBlock(id)
    if (!block || id === parentId || (parentId !== null && (blockDefinitions[block.key].type === 'container' || contains(block, parentId)))) return false
    const destination = getTarget(parentId)
    if (!destination) return false
    const origin = getTarget(block.parentId)
    if (!origin) return false
    const originIndex = origin.findIndex(item => item.id === id)
    if (originIndex === -1) return false
    origin.splice(originIndex, 1)
    // If dragged below itself in the same list, the removal shifts the target position.
    const correctedIndex = origin === destination && index > originIndex ? index - 1 : index
    block.parentId = parentId
    if (correctedIndex >= 0 && correctedIndex <= destination.length) destination.splice(correctedIndex, 0, block)
    else destination.push(block)
    return true
  }

  function updateField(id: string, name: string, value: FieldValue): boolean {
    const block = findBlock(id)
    if (!block || !blockDefinitions[block.key].fields?.some(field => field.name === name)) return false
    block.fields[name] = cloneValue(value)
    return true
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
  return { blocks, blockCount, findBlock, addBlock, removeBlock, moveBlock, updateField, togglePixel, clearGrid, clearWorkspace, loadExample }
})
