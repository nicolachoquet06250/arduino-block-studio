import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import App from '@/App.vue'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })

describe('SPEC-21 / SPEC-64: navigation de l’éditeur', () => {
  it('place Code C++ avant Simulateur Arduino et cache les boutons palette en câblage', async () => {
    const wrapper = mount(App)
    const tabs = wrapper.findAll('#tab-btn-code, #tab-btn-sim')
    expect(tabs.map(tab => tab.attributes('id'))).toEqual(['tab-btn-code', 'tab-btn-sim'])
    expect(wrapper.find('button[aria-label="Afficher la palette de blocs"]').exists()).toBe(true)
    expect(wrapper.find('button[aria-controls="mobile-palette"][aria-label*="panneau Palette"]').exists()).toBe(true)
    const switcher = wrapper.find('#editor-mode-switch')
    await switcher.setValue(true)
    expect(wrapper.find('button[aria-label="Afficher la palette de blocs"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-controls="mobile-palette"][aria-label*="panneau Palette"]').exists()).toBe(false)
    expect(wrapper.find('#mobile-palette').exists()).toBe(false)
    await switcher.setValue(false)
    expect(wrapper.find('button[aria-label="Afficher la palette de blocs"]').exists()).toBe(true)
    expect(wrapper.find('#mobile-palette').exists()).toBe(true)
    wrapper.unmount()
  })
})
