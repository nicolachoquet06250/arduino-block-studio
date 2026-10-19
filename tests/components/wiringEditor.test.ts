import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppHeader from '@/components/AppHeader.vue'
import WiringEditor from '@/components/WiringEditor.vue'
import { useProjectsStore } from '@/stores/projects'
import { useUiStore } from '@/stores/ui'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })
describe('SPEC-64: éditeur graphique de câblage', () => {
  it('ouvre le panneau natif et crée, configure puis retire une connexion Arduino Uno', async () => {
    const p=useProjectsStore();p.initialize()
    const header=mount(AppHeader)
    const editor=mount(WiringEditor)
    expect(header.find('#btn-run').element.nextElementSibling).toBe(header.find('#btn-compile').element)
    await header.find('#btn-tools-menu').trigger('click')
    await header.find('#btn-wiring').trigger('click')
    expect(useUiStore().wiringOpen).toBe(true)
    expect(editor.find('#wiring-canvas').exists()).toBe(true)
    await editor.find('[data-add-wiring="led"]').trigger('click')
    expect(editor.findAll('[data-wiring-node]')).toHaveLength(1)
    expect(editor.findAll('[data-wiring-wire]').length).toBeGreaterThan(0)
    expect(editor.find('#wire-pin-SIG').exists()).toBe(true)
    await editor.find('#wire-pin-SIG').setValue('D3')
    expect(p.wiringDevices[0]?.pins.SIG).toBe('D3')
    await editor.find('#wiring-delete').trigger('click')
    expect(p.wiringDevices).toHaveLength(0)
    await editor.find('button[aria-label="Fermer le câblage"]').trigger('click')
    expect(editor.find('[role="dialog"]').exists()).toBe(false)
    header.unmount();editor.unmount()
  })
  it('déplace un composant avec un pointeur sur le SVG et conserve les coordonnées', async () => {
    const p=useProjectsStore();p.initialize()
    const id=p.addWiringDevice('button')!
    useUiStore().wiringOpen=true
    const editor=mount(WiringEditor)
    const canvas=editor.find('#wiring-canvas')
    vi.spyOn(canvas.element,'getBoundingClientRect').mockReturnValue({
      x:0,y:0,width:850,height:480,top:0,left:0,right:850,bottom:480,toJSON:()=>({}),
    })
    const start=p.wiringDevices[0]!.x
    await editor.find('[data-wiring-node]').trigger('pointerdown',{pointerId:7,clientX:100,clientY:150,button:0,pointerType:'mouse'})
    await canvas.trigger('pointermove',{pointerId:7,clientX:170,clientY:165})
    await canvas.trigger('pointerup',{pointerId:7,clientX:170,clientY:165})
    expect(p.wiringDevices.find(x=>x.id===id)?.x).toBe(start+70)
    editor.unmount()
  })
})
