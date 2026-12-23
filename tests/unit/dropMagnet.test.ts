import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '~/stores/workspace'
import { useHistoryStore } from '~/stores/history'
import { useBlockDnD } from '~/composables/useBlockDnD'
import { commitDrop, resolveDropTarget } from '~/services/dropMagnet'

let scope: ReturnType<typeof effectScope>
let canvas: HTMLElement
let list: HTMLElement
const delay = { action: 'add', key: 'delay' } as const
function box(parent: HTMLElement, data: Record<string, string>, x: number, y: number, width: number, height: number) {
  const node = document.createElement('div')
  Object.assign(node.dataset, data)
  node.getBoundingClientRect = () => new DOMRect(x, y, width, height)
  parent.append(node)
  return node
}
beforeEach(() => {
  setActivePinia(createPinia())
  scope = effectScope()
  canvas = box(document.body, {}, 0, 0, 700, 500)
  canvas.id = 'workspace'
  list = box(canvas, {}, 10, 10, 680, 480)
  list.id = 'workspace-blocks'
})
afterEach(() => {
  scope.stop()
  canvas.remove()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Aimant des blocs', () => {
  it('UNIT-DND-MAGNET-01: ordre et historique du dépôt entre deux blocs', () => {
    const ws = useWorkspaceStore()
    const setup = ws.addBlock('setup')!
    const ids = [1, 2, 3].map(ms => ws.addBlock('delay', { ms }, setup)!)
    const card = box(list, { blockId: setup }, 20, 40, 350, 260)
    const children = box(card, { dropInside: setup }, 30, 80, 330, 210)
    ids.forEach((blockId, i) => box(children, { blockId }, 40, 90 + 60 * i, 310, 40))
    const history = useHistoryStore()
    history.reset()
    const move = { action: 'move', id: ids[2]! } as const
    const at = (y: number) => resolveDropTarget(ws, move, children, 50, y)
    expect(at(135)).toMatchObject({ position: 'below', parentId: setup, index: 1 })
    expect(at(148)).toMatchObject({ position: 'above', parentId: setup, index: 1 })
    expect(resolveDropTarget(ws, delay, list, 35, 22)?.position).toBe('above')
    expect(resolveDropTarget(ws, delay, list, 35, 21)?.position).toBe('inside')
    history.capture()
    expect(history.canUndo).toBe(false)
    expect(commitDrop(ws, move, at(135)!)).toBe(true)
    const order = () => ws.findBlock(setup)!.children.map(b => b.fields.ms)
    expect(order()).toEqual([1, 3, 2])
    expect(history.undo()).toBe(true)
    expect(order()).toEqual([1, 2, 3])
    expect(history.canUndo).toBe(false)
  })

  it('UNIT-DND-MAGNET-02: champs compatibles et opérandes imbriqués', () => {
    const ws = useWorkspaceStore()
    const id = ws.addBlock('variable', { name: 'durée', mode: 'init', dataType: 'int' })!
    const move = { action: 'move', id } as const
    const loop = ws.addBlock('while_loop')!
    const bool = box(box(list, { blockId: loop }, 20, 30, 380, 100),
      { expressionOwner: loop, expressionField: 'condition' }, 100, 50, 64, 32)
    expect(resolveDropTarget(ws, move, bool, 110, 63)).toBeNull()
    expect(resolveDropTarget(ws, move, bool.parentElement, 174, 63)).toBeNull()
    const owner = ws.addBlock('delay')!
    ws.setOperationField(owner, 'ms', [], 'op_add', 2, 7)
    const card = box(list, { blockId: owner }, 20, 150, 380, 70)
    const fields = { expressionOwner: owner, expressionField: 'ms' }
    const left = box(card, { ...fields, expressionPath: 'left' }, 110, 160, 60, 34)
    box(card, { ...fields, expressionPath: 'right' }, 190, 160, 60, 34)
    expect(resolveDropTarget(ws, move, card, 180, 180)).toBeNull()
    const target = resolveDropTarget(ws, move, card, 98, 180)
    expect(target?.position).toBe('field')
    expect(target?.element).toBe(left)
    expect(ws.findBlock(owner)!.fields.ms).toMatchObject({ left: 2, right: 7 })
    expect(commitDrop(ws, move, target!)).toBe(true)
    expect(ws.findBlock(owner)!.fields.ms).toMatchObject({ left: { kind: 'reference', name: 'durée' }, right: 7 })
    expect(ws.blocks.map(b => b.id)).toEqual([id, loop, owner])
    left.dataset.expressionPath = 'other'
    expect(resolveDropTarget(ws, move, left, 120, 180)).toBeNull()
  })

  it('UNIT-DND-MAGNET-03: imbrication, cycles et chaînes conditionnelles', () => {
    const ws = useWorkspaceStore()
    const condition = ws.addBlock('if')!
    const fallback = ws.addBlock('else')!
    const parent = box(list, { blockId: condition }, 30, 40, 360, 130)
    const children = box(parent, { dropInside: condition }, 50, 100, 330, 50)
    box(list, { blockId: fallback }, 30, 182, 360, 130)
    expect(resolveDropTarget(ws, delay, parent, 140, 90)).toMatchObject({ position: 'inside', parentId: condition })
    expect(resolveDropTarget(ws, delay, list, 140, 176)).toBeNull()
    expect(resolveDropTarget(ws, { action: 'add', key: 'else_if' }, list, 140, 176)?.position).toBe('below')
    expect(resolveDropTarget(ws, { action: 'add', key: 'setup' }, children, 140, 120)).toBeNull()
    const inner = ws.addBlock('if', {}, condition)!
    expect(ws.canDropBlock({ action: 'move', id: condition }, inner)).toBe(false)
    const sw = ws.addBlock('switch_control')!
    expect(ws.canDropBlock(delay, sw)).toBe(false)
    expect(ws.canDropBlock({ action: 'add', key: 'switch_branch' }, sw)).toBe(true)
    expect(ws.canDropBlock({ action: 'add', key: 'function_return' }, null)).toBe(false)
    expect(ws.canDropBlock({ action: 'add', key: 'param' }, null)).toBe(false)
    const loop = ws.addBlock('for_loop')!
    const nested = ws.addBlock('if', {}, loop)!
    const pause = ws.addBlock('delay', {}, nested)!
    expect(ws.setBuiltinField(pause, 'ms', [], { kind: 'builtin', key: 'for_counter', args: { loopId: loop } })).toBe(true)
    expect(ws.canDropBlock({ action: 'move', id: nested }, null)).toBe(false)
    expect(ws.moveBlock(nested, null)).toBe(false)
    expect(ws.canDropBlock({ action: 'move', id: loop }, condition)).toBe(true)
    const fn = ws.createFunction()
    expect(resolveDropTarget(ws, { action: 'add', key: 'function_return' }, list, 490, 340))
      .toMatchObject({ position: 'inside', parentId: fn })
  })

  it('UNIT-DND-MAGNET-04: aperçu HTML5, dépôt unique et nettoyage', () => {
    const ws = useWorkspaceStore()
    const dnd = scope.run(() => useBlockDnD())!
    const setup = ws.addBlock('setup')!
    const card = box(list, { blockId: setup }, 30, 40, 360, 130)
    const children = box(card, { dropInside: setup }, 50, 100, 330, 50)
    let raw = ''
    const transfer = { setData: (_: string, value: string) => { raw = value }, getData: vi.fn(() => raw), dropEffect: '' }
    function drag(type: string, y: number) {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 140, clientY: y })
      Object.defineProperty(event, 'dataTransfer', { value: transfer })
      return event as DragEvent
    }
    const bubble = vi.fn()
    card.addEventListener('drop', bubble)
    dnd.startPaletteDrag(drag('dragstart', 1), 'delay')
    card.dispatchEvent(drag('dragover', 90))
    expect(transfer.getData).not.toHaveBeenCalled()
    expect(transfer.dropEffect).toBe('copy')
    expect(children.dataset.dropMagnet).toBe('inside')
    expect(ws.blockCount).toBe(1)
    card.dispatchEvent(drag('drop', 42))
    expect(ws.blockCount).toBe(2)
    expect(ws.blocks[0]!.key).toBe('delay')
    expect(bubble).not.toHaveBeenCalled()
    expect(children.dataset.dropMagnet).toBeUndefined()
    dnd.startBlockDrag(drag('dragstart', 1), ws.blocks[0]!.id)
    card.dispatchEvent(drag('dragover', 90))
    expect(children.dataset.dropMagnet).toBe('inside')
    window.dispatchEvent(drag('dragend', 90))
    expect(children.dataset.dropMagnet).toBeUndefined()
    card.dispatchEvent(drag('dragover', 90))
    expect(children.dataset.dropMagnet).toBeUndefined()
    expect(ws.findBlock(setup)!.children).toHaveLength(0)
  })

  it('UNIT-DND-MAGNET-05: rayon tactile et annulation du geste', () => {
    vi.useFakeTimers()
    const ws = useWorkspaceStore()
    const dnd = scope.run(() => useBlockDnD())!
    const setup = ws.addBlock('setup')!
    const card = box(list, { blockId: setup }, 30, 40, 360, 130)
    const zone = box(card, { dropInside: setup }, 50, 100, 330, 50)
    expect(resolveDropTarget(ws, delay, card, 140, 78)?.position).toBe('above')
    expect(resolveDropTarget(ws, delay, document.body, 140, 78, true)).toBeNull()
    const source = document.createElement('button')
    source.dataset.paletteKey = 'delay'
    const hit = vi.fn(() => card)
    const previous = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: hit })
    const pointer = (type: string, x: number, y: number) => {
      const e = new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: y, cancelable: true })
      Object.defineProperties(e, { pointerType: { value: 'touch' }, pointerId: { value: 3 }, isPrimary: { value: true } })
      return e as PointerEvent
    }
    source.addEventListener('pointerdown', e => dnd.startTouchPaletteDrag(e, 'delay'))
    try {
      for (const end of ['pointercancel', 'pointerup']) {
        source.dispatchEvent(pointer('pointerdown', 1, 1))
        vi.advanceTimersByTime(1000)
        window.dispatchEvent(pointer('pointermove', 140, 78))
        expect(zone.dataset.dropMagnet).toBe('inside')
        expect(document.body.querySelector('[aria-hidden="true"]')?.textContent).toBe('Attendre (Pause)')
        window.dispatchEvent(pointer(end, 140, 78))
        expect(zone.dataset.dropMagnet).toBeUndefined()
        expect(document.body.querySelector('[aria-hidden="true"]')).toBeNull()
        expect(ws.findBlock(setup)!.children.length).toBe(end === 'pointerup' ? 1 : 0)
      }
      expect(dnd.consumeTouchClick()).toBe(true)
    } finally {
      if (previous) Object.defineProperty(document, 'elementFromPoint', previous)
      else Reflect.deleteProperty(document, 'elementFromPoint')
    }
  })
})
