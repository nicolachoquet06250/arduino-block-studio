import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'

describe('workspace store (setup syntax)', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('loads the complete blink example recursively', () => {
    const store = useWorkspaceStore()
    store.loadExample('blink')
    expect(store.blocks).toHaveLength(2)
    expect(store.blockCount).toBe(7)
    expect(store.findBlock('d2')?.fields.state).toBe('LOW')
  })
  it('creates a block with independent default field arrays', () => {
    const store = useWorkspaceStore()
    const first = store.addBlock('matrix_custom')!
    const second = store.addBlock('matrix_custom')!
    expect(store.togglePixel(first, 2)).toBe(true)
    expect(store.findBlock(first)?.fields.grid).toHaveProperty('2', 1)
    expect(store.findBlock(second)?.fields.grid).toHaveProperty('2', 0)
  })
  it('changes fields and counts children', () => {
    const store = useWorkspaceStore()
    const parent = store.addBlock('setup')!
    const id = store.addBlock('digital_write', { pin: 9, state: 'LOW' }, parent)!
    expect(store.blockCount).toBe(2)
    expect(store.updateField(id, 'state', 'HIGH')).toBe(true)
    expect(store.findBlock(id)?.fields.state).toBe('HIGH')
    expect(store.updateField(id, 'unknown', 'bad')).toBe(false)
  })
  it('moves a block between the root and a nested container', () => {
    const store = useWorkspaceStore()
    const setup = store.addBlock('setup')!
    const id = store.addBlock('delay')!
    expect(store.moveBlock(id, setup)).toBe(true)
    expect(store.blocks).toHaveLength(1)
    expect(store.findBlock(id)?.parentId).toBe(setup)
    expect(store.moveBlock(id)).toBe(true)
    expect(store.blocks).toHaveLength(2)
  })
  it('reorders siblings precisely', () => {
    const store = useWorkspaceStore()
    const id1 = store.addBlock('delay')!
    const id2 = store.addBlock('serial_print')!
    const id3 = store.addBlock('pin_mode')!
    expect(store.moveBlock(id1, null, 3)).toBe(true)
    expect(store.blocks.map(b => b.id)).toEqual([id2, id3, id1])
    expect(store.moveBlock(id1, null, 0)).toBe(true)
    expect(store.blocks.map(b => b.id)).toEqual([id1, id2, id3])
  })
  it('blocks circular parenting and invalid destinations', () => {
    const store = useWorkspaceStore()
    const id = store.addBlock('setup')!
    const other = store.addBlock('loop')!
    expect(store.moveBlock(id, id)).toBe(false)
    expect(store.moveBlock(id, other)).toBe(false)
    expect(store.addBlock('setup', {}, other)).toBeNull()
    expect(store.addBlock('pin_mode', {}, 'invalid')).toBeNull()
  })
  it('removes all nested blocks and clears the workspace', () => {
    const store = useWorkspaceStore()
    const parent = store.addBlock('loop')!
    const id = store.addBlock('delay', {}, parent)!
    expect(store.removeBlock(id)).toBe(true)
    expect(store.blockCount).toBe(1)
    store.clearWorkspace()
    expect(store.blockCount).toBe(0)
  })
  it.each(['blink', 'potentiometer', 'matrix', 'buzzer', 'serial'] as const)('loads example %s', name => {
    const store = useWorkspaceStore()
    store.loadExample(name)
    expect(store.blocks.map(b => b.key)).toEqual(['setup', 'loop'])
    expect(store.blockCount).toBeGreaterThan(2)
  })
})
