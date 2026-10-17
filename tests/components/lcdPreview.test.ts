import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import LcdPreview from '@/components/LcdPreview.vue'
import { useWorkspaceStore } from '@/stores/workspace'
import { useSimulatorStore } from '@/stores/simulator'

beforeEach(() => setActivePinia(createPinia()))

describe('aperçu LCD dans la barre de simulation', () => {
  it('LCD-COMP-01: the LCD preview reads the reactive character grid and backlight control', async () => {
    const w=useWorkspaceStore(),sim=useSimulatorStore()
    const view=mount(LcdPreview)
    expect(view.find('[data-testid="lcd-preview"]').exists()).toBe(true)
    expect(view.find('[data-connected]').attributes('data-connected')).toBe('false')
    const init=w.addBlock('lcd_i2c',{mode:'begin',columns:20})!
    sim.execute(w.findBlock(init)!)
    const printed=w.addBlock('lcd_i2c',{mode:'print',message:'HELLO'})!
    sim.execute(w.findBlock(printed)!)
    await nextTick()
    expect(view.find('[data-connected]').attributes('data-connected')).toBe('true')
    expect(view.find('[data-lcd-row="0"]').text()).toContain('HELLO')
    expect(view.text()).toContain('20 × 2')
    await view.find('button[aria-label="Basculer le rétroéclairage LCD"]').trigger('click')
    expect(sim.lcdBacklight).toBe(false)
    expect(view.find('[data-testid="lcd-screen"]').classes()).toHaveLength(2)
  })

  it('LCD-COMP-02: LCD navigation remains displayed after menu actions and reset', async () => {
    const sim=useSimulatorStore(),view=mount(LcdPreview)
    const menu={id:'m',key:'lcd_menu',parentId:null,children:[],fields:{mode:'define',entries:'Début|Options'}} as const
    sim.execute({ ...menu, children:[] })
    await nextTick()
    expect(view.find('[data-lcd-row="0"]').text()).toContain('Début')
    sim.reset()
    await nextTick()
    expect(view.find('[data-lcd-row="0"]').text()).toBe('')
    expect(view.find('button').attributes('aria-pressed')).toBe('true')
  })
})
