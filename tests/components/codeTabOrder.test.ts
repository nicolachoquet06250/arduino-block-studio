import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import RightSidebar from '@/components/RightSidebar.vue'

beforeEach(() => setActivePinia(createPinia()))

describe('SPEC-21: ordre des onglets de l’inspecteur', () => {
  it('affiche Code C++ juste avant Simulateur Arduino', () => {
    const wrapper = mount(RightSidebar, { global: { stubs: {
      ArduinoSimulator: true, CodePanel: true, SerialMonitor: true, SerialPlot: true, DebuggerPanel: true,
    } } })
    const buttons = wrapper.findAll('button[id^="tab-btn-"]')
    expect(buttons[0]?.attributes('id')).toBe('tab-btn-code')
    expect(buttons[1]?.attributes('id')).toBe('tab-btn-sim')
    wrapper.unmount()
  })
})
