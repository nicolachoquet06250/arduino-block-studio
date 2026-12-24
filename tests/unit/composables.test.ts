import { useEditorAccessStore } from '~/stores/editorAccess'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useBlockDnD } from '~/composables/useBlockDnD'
import { useDragTrash } from '~/composables/useDragTrash'
import { useCodeExport } from '~/composables/useCodeExport'
import { useSimulationClock } from '~/composables/useSimulationClock'
import { useToast } from '~/composables/useToast'
import { useWorkspaceStore } from '~/stores/workspace'
import { useSimulatorStore } from '~/stores/simulator'
import { useUiStore } from '~/stores/ui'

type FakePointer = PointerEvent
function pointer(type: string, x: number, y: number, id = 1): FakePointer {
  const event = new MouseEvent(type, { bubbles:true, cancelable:true, clientX:x, clientY:y, button:0 })
  Object.defineProperties(event, {
    pointerId:{value:id}, pointerType:{value:'touch'}, isPrimary:{value:true},
  })
  return event as FakePointer
}
function fakeDrag(payload?: string, currentTarget: HTMLElement = document.body, x=0, y=0): DragEvent {
  return {
    dataTransfer: payload === undefined ? null : {
      getData: vi.fn().mockReturnValue(payload), setData: vi.fn(), effectAllowed: 'none',
    },
    currentTarget, clientX:x, clientY:y, preventDefault:vi.fn(), stopPropagation:vi.fn(),
  } as unknown as DragEvent
}
function rect(x:number,y:number,w:number,h:number): DOMRect {
  return { left:x, top:y, right:x+w, bottom:y+h, width:w, height:h, x, y,
    toJSON:()=>({}) } as DOMRect
}
let scope: ReturnType<typeof effectScope>
beforeEach(() => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  scope = effectScope()
  document.body.innerHTML = ''
})
afterEach(() => {
  scope.stop()
  useDragTrash().end()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useDragTrash composable', () => {
  function fixture() {
    const trigger=document.createElement('button')
    trigger.dataset.trashTrigger=''
    trigger.getBoundingClientRect=()=>rect(340,10,45,34)
    document.body.append(trigger)
    const zone=document.createElement('div')
    zone.dataset.trashDropZone=''
    zone.getBoundingClientRect=()=>rect(220,62,170,85)
    document.body.append(zone)
    return { trigger, zone }
  }
  it('composable: only exposes trash near clear button while moving an existing block', () => {
    fixture()
    const trash=useDragTrash()
    trash.move(350,22)
    expect(trash.visible.value).toBe(false)
    trash.start('unused')
    trash.move(100,320)
    expect(trash.visible.value).toBe(false)
    trash.move(350,22)
    expect(trash.visible.value).toBe(true)
    expect(trash.over.value).toBe(false)
    trash.move(280,90)
    expect(trash.over.value).toBe(true)
    trash.move(1,500)
    expect(trash.visible.value).toBe(false)
    trash.end()
    expect(trash.blockId.value).toBeNull()
  })
  it('composable: drops only inside trash and removes only the dragged block', () => {
    fixture()
    const store=useWorkspaceStore()
    const id=store.addBlock('delay')!
    const other=store.addBlock('pin_mode')!
    const trash=useDragTrash()
    trash.start(id)
    expect(trash.drop(100,300)).toBe(false)
    expect(store.findBlock(id)).toBeDefined()
    trash.start(id)
    expect(trash.drop(250,100)).toBe(true)
    expect(store.findBlock(id)).toBeUndefined()
    expect(store.findBlock(other)).toBeDefined()
    expect(trash.visible.value).toBe(false)
  })
  it('composable: missing button and invalid identifiers never remove another block', () => {
    const store=useWorkspaceStore()
    store.addBlock('delay')
    const trash=useDragTrash()
    trash.start('not-a-block')
    trash.move(400,20)
    expect(trash.visible.value).toBe(false)
    expect(trash.drop(400,20)).toBe(false)
    expect(store.blockCount).toBe(1)
  })
})

describe('useBlockDnD composable', () => {
  function fixture() {
    const canvas=document.createElement('div')
    canvas.id='workspace'
    const list=document.createElement('div')
    list.id='workspace-blocks'
    canvas.append(list)
    document.body.append(canvas)
    Object.defineProperty(document, 'elementFromPoint', { configurable:true, value:vi.fn().mockReturnValue(list) })
    const source=document.createElement('button')
    source.dataset.paletteKey='delay'
    document.body.append(source)
    return { list, source }
  }
  it('composable: palette HTML5 drag writes payload, and drop inserts a block', () => {
    const dnd=scope.run(()=>useBlockDnD())!
    const source=document.createElement('button')
    const start=fakeDrag('{}',source)
    dnd.startPaletteDrag(start,'delay')
    expect(start.dataTransfer!.setData).toHaveBeenCalledWith('text/plain',JSON.stringify({action:'add',key:'delay'}))
    dnd.drop(fakeDrag(JSON.stringify({action:'add',key:'delay'})),null)
    expect(useWorkspaceStore().blockCount).toBe(1)
    const id = useWorkspaceStore().blocks[0]!.id
    const block = document.createElement('div')
    block.dataset.blockId = id
    block.getBoundingClientRect = () => rect(0, 0, 120, 40)
    document.body.append(block)
    const moveStart = fakeDrag('{}', block)
    dnd.startBlockDrag(moveStart, id)
    expect(moveStart.dataTransfer!.setData).toHaveBeenCalledWith('text/plain', JSON.stringify({action:'move',id}))
    // Trigger the window-level dragover listener and then finish the drag via dropBeside.
    window.dispatchEvent(new Event('dragover'))
    dnd.dropBeside(fakeDrag(JSON.stringify({action:'move',id}), block, 12, 32), { ...useWorkspaceStore().blocks[0]! })
    expect(useWorkspaceStore().blockCount).toBe(1)
    const hover=fakeDrag('{}',source)
    dnd.acceptDrag(hover,'above')
    expect(dnd.hover.value).toBe('above')
    expect(hover.preventDefault).toHaveBeenCalled()
  })
  it('composable: rejects invalid HTML5 payload and reports failed circular drops', () => {
    const store=useWorkspaceStore()
    const setup=store.addBlock('setup')!
    const dnd=scope.run(()=>useBlockDnD())!
    dnd.drop(fakeDrag('invalid'),null)
    dnd.drop(fakeDrag('{"action":"add","key":"not-valid"}'),null)
    expect(store.blockCount).toBe(1)
    dnd.drop(fakeDrag(JSON.stringify({action:'move',id:setup})),setup)
    expect(useUiStore().notices.some(n=>n.type==='error')).toBe(true)
  })
  it('composable: moving before one second cancels activation without modifying workspace or scroll', () => {
    const {source}=fixture()
    const store=useWorkspaceStore()
    const dnd=scope.run(()=>useBlockDnD())!
    const started=vi.fn()
    const down=pointer('pointerdown',10,10)
    Object.defineProperty(down,'currentTarget',{value:source})
    Object.defineProperty(down,'target',{value:source})
    dnd.startTouchPaletteDrag(down, 'delay',started)
    const event=pointer('pointermove',30,50)
    window.dispatchEvent(event)
    vi.advanceTimersByTime(1100)
    window.dispatchEvent(pointer('pointerup',30,50))
    expect(started).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
    expect(store.blockCount).toBe(0)
  })
  it('composable: long press activates after one second then touch drop inserts one block', () => {
    const {source}=fixture()
    const dnd=scope.run(()=>useBlockDnD())!
    const started=vi.fn()
    const down=pointer('pointerdown',10,10)
    Object.defineProperty(down,'currentTarget',{value:source})
    Object.defineProperty(down,'target',{value:source})
    dnd.startTouchPaletteDrag(down,'delay',started)
    vi.advanceTimersByTime(999)
    expect(started).not.toHaveBeenCalled()
    const preHoldScroll = new Event('touchmove', { cancelable: true })
    window.dispatchEvent(preHoldScroll)
    expect(preHoldScroll.defaultPrevented).toBe(false)
    vi.advanceTimersByTime(1)
    const afterHoldScroll = new Event('touchmove', { cancelable: true })
    window.dispatchEvent(afterHoldScroll)
    expect(afterHoldScroll.defaultPrevented).toBe(true)
    const move=pointer('pointermove',80,100)
    window.dispatchEvent(move)
    expect(started).toHaveBeenCalledTimes(1)
    expect(move.defaultPrevented).toBe(true)
    window.dispatchEvent(pointer('pointerup',80,100))
    expect(useWorkspaceStore().blockCount).toBe(1)
    expect(dnd.consumeTouchClick()).toBe(true)
    expect(dnd.consumeTouchClick()).toBe(false)
  })
  it('composable: touch cancellation after long press leaves the block tree unchanged', () => {
    const {source}=fixture()
    const store=useWorkspaceStore()
    const id=store.addBlock('delay')!
    const card=document.createElement('div')
    card.dataset.blockId=id
    card.append(source)
    document.body.append(card)
    const dnd=scope.run(()=>useBlockDnD())!
    const down=pointer('pointerdown',10,10)
    Object.defineProperty(down,'currentTarget',{value:source})
    Object.defineProperty(down,'target',{value:source})
    dnd.startTouchBlockDrag(down,id)
    vi.advanceTimersByTime(1000)
    window.dispatchEvent(pointer('pointermove',80,100))
    window.dispatchEvent(pointer('pointercancel',80,100))
    expect(store.blockCount).toBe(1)
    expect(store.findBlock(id)).toBeDefined()
  })
  it('composable: drag rejection of a nested container keeps parent unchanged', () => {
    const store=useWorkspaceStore()
    const setup=store.addBlock('setup')!
    const loop=store.addBlock('loop')!
    const dnd=scope.run(()=>useBlockDnD())!
    dnd.drop(fakeDrag(JSON.stringify({action:'move',id:loop})),setup)
    expect(store.findBlock(loop)?.parentId).toBeNull()
    expect(useUiStore().notices).toHaveLength(1)
  })
})

describe('useToast composable', () => {
  it('composable: notifications automatically disappear after three seconds', () => {
    const toast=scope.run(()=>useToast())!
    toast.showToast('Une notification','success')
    expect(useUiStore().notices).toHaveLength(1)
    expect(useUiStore().notices[0]?.type).toBe('success')
    vi.advanceTimersByTime(2999)
    expect(useUiStore().notices).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(useUiStore().notices).toHaveLength(0)
  })
  it('composable: disposal cancels scheduled dismissal', () => {
    const toast=scope.run(()=>useToast())!
    toast.showToast('Persist on disposal')
    scope.stop()
    vi.advanceTimersByTime(3100)
    expect(useUiStore().notices).toHaveLength(1)
  })
})

describe('useCodeExport composable', () => {
  beforeEach(() => { useEditorAccessStore().setConnected('decouverte', false) })
  it('composable: copying C++ code announces success', async () => {
    const writeText=vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}})
    const exporter=scope.run(()=>useCodeExport())!
    await exporter.copyCode('void loop() {}')
    expect(writeText).toHaveBeenCalledWith('void loop() {}')
    expect(useUiStore().notices.at(-1)?.type).toBe('success')
  })
  it('composable: clipboard rejection surfaces an error instead of throwing', async () => {
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:vi.fn().mockRejectedValue(Error('denied'))}})
    const exporter=scope.run(()=>useCodeExport())!
    await exporter.copyCode('test')
    expect(useUiStore().notices.at(-1)?.type).toBe('error')
  })
  it('composable: downloading ino revokes the Blob URL', () => {
    const create=vi.fn().mockReturnValue('blob:mock')
    const revoke=vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, {createObjectURL:create,revokeObjectURL:revoke}))
    const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{})
    const exporter=scope.run(()=>useCodeExport())!
    exporter.downloadCode('void setup(){}')
    expect(click).toHaveBeenCalledOnce()
    expect(revoke).toHaveBeenCalledWith('blob:mock')
    expect(document.querySelector('a[download]')).toBeNull()
  })
})

describe('useSimulationClock composable', () => {
  it('composable: executes setup immediately and loop on scheduled ticks', () => {
    const workspace=useWorkspaceStore()
    const setup=workspace.addBlock('setup')!
    workspace.addBlock('digital_write',{pin:13,state:'HIGH'},setup)
    const loop=workspace.addBlock('loop')!
    workspace.addBlock('digital_write',{pin:13,state:'LOW'},loop)
    const sim=useSimulatorStore()
    const clock=scope.run(()=>useSimulationClock())!
    clock.start()
    expect(sim.running).toBe(true)
    expect(sim.led13).toBe(true)
    vi.advanceTimersByTime(0)
    expect(sim.led13).toBe(false)
    clock.stop()
    expect(sim.running).toBe(false)
  })
  it('composable: delay uses its millisecond duration and pauses next instruction', () => {
    const workspace=useWorkspaceStore()
    const loop=workspace.addBlock('loop')!
    workspace.addBlock('delay',{ms:500},loop)
    workspace.addBlock('digital_write',{pin:13,state:'HIGH'},loop)
    const sim=useSimulatorStore()
    const clock=scope.run(()=>useSimulationClock())!
    clock.toggle()
    vi.advanceTimersByTime(499)
    expect(sim.led13).toBe(false)
    vi.advanceTimersByTime(1)
    expect(sim.led13).toBe(true)
    clock.toggle()
    expect(sim.running).toBe(false)
  })
  it('composable: empty program polls without hardware execution', () => {
    const clock=scope.run(()=>useSimulationClock())!
    clock.start()
    vi.advanceTimersByTime(400)
    expect(useSimulatorStore().running).toBe(true)
    scope.stop()
    expect(useSimulatorStore().running).toBe(false)
  })
  it('composable: changes to workspace restart running simulation', async () => {
    const workspace=useWorkspaceStore()
    workspace.addBlock('delay')
    const clock=scope.run(()=>useSimulationClock())!
    clock.start()
    workspace.addBlock('pin_mode')
    await nextTick()
    expect(useSimulatorStore().serialLines.filter(s=>s.includes('Démarrage')).length).toBeGreaterThan(1)
    clock.stop()
  })
})
