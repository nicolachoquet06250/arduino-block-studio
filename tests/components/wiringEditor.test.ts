import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppHeader from '~/components/AppHeader.vue'
import WiringEditor from '~/components/WiringEditor.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })
describe('SPEC-64: éditeur graphique de câblage', () => {
  it('ouvre le panneau natif et crée, configure puis retire une connexion Arduino Uno', async () => {
    const p=useProjectsStore();p.initialize()
    const header=mount(AppHeader)
    const editor=mount(WiringEditor)
    expect(header.find('#btn-run').element.nextElementSibling).toBe(header.find('#btn-compile').element)
    expect(header.find('#btn-wiring').exists()).toBe(false)
    expect(editor.find('#wiring-canvas').exists()).toBe(true)
    await editor.find('[data-add-wiring="led"]').trigger('click')
    expect(editor.findAll('[data-wiring-node]')).toHaveLength(2)
    expect(editor.findAll('[data-wiring-wire]').length).toBeGreaterThan(0)
    expect(editor.find('#wire-pin-SIG').exists()).toBe(true)
    await editor.find('#wire-pin-SIG').setValue('D3')
    expect(p.wiringDevices.at(-1)?.pins.SIG).toBe('D3')
    await editor.find('#wiring-delete').trigger('click')
    expect(p.wiringDevices).toHaveLength(1)
    expect(editor.find('[role="dialog"]').exists()).toBe(false)
    await editor.get('[data-add-wiring="led"]').trigger('click')
    await editor.get('[data-add-wiring="led"]').trigger('click')
    expect(p.wiringDevices.filter(device => device.type === 'led').map(device => device.pins.SIG))
      .toEqual(['D13', 'D12', 'D11'])
    expect(editor.get('#wire-pin-SIG').element).toHaveProperty('value', 'D11')
    await editor.get('[data-add-wiring="lcd"]').trigger('click')
    await editor.get('[data-add-wiring="lcd"]').trigger('click')
    expect(p.wiringDevices.filter(device => device.type === 'lcd')).toHaveLength(1)
    expect(editor.get('[role="alert"]').text()).toContain('Afficheur LCD I²C : aucune broche compatible libre')

    const workspace = useWorkspaceStore()
    workspace.clearWorkspace()
    for (let index = 0; index < 3; index++) workspace.addBlock('servo_write', { pin: 9 })
    const before = JSON.stringify(workspace.blocks)
    await editor.get('#wiring-sync').trigger('click')
    expect(p.wiringDevices.filter(device => device.type === 'servo').map(device => device.pins.SIG)).toEqual(['D9'])
    expect(editor.find('[role="alert"]').exists()).toBe(false)
    await editor.get('#wiring-sync').trigger('click')
    expect(p.wiringDevices.filter(device => device.type === 'servo')).toHaveLength(1)
    expect(JSON.stringify(workspace.blocks)).toBe(before)
    header.unmount();editor.unmount()
  })
  it('déplace un composant avec un pointeur sur le SVG et conserve les coordonnées', async () => {
    const p=useProjectsStore();p.initialize()
    const id=p.addWiringDevice('button')!
    const editor=mount(WiringEditor)
    const canvas=editor.find('#wiring-canvas')
    vi.spyOn(canvas.element,'getBoundingClientRect').mockReturnValue({
      x:0,y:0,width:850,height:480,top:0,left:0,right:850,bottom:480,toJSON:()=>({}),
    })
    const start=p.wiringDevices.find(x=>x.id===id)!.x
    await editor.find('[data-wiring-node="'+id+'"]').trigger('pointerdown',{pointerId:7,clientX:100,clientY:150,button:0,pointerType:'mouse'})
    await canvas.trigger('pointermove',{pointerId:7,clientX:170,clientY:165})
    await canvas.trigger('pointerup',{pointerId:7,clientX:170,clientY:165})
    expect(p.wiringDevices.find(x=>x.id===id)?.x).toBe(Math.min(680, start+70))
    editor.unmount()
  })
})
