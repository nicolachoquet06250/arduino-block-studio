import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import App from '@/App.vue'
import MatrixEditor from '@/components/MatrixEditor.vue'
import { useWorkspaceStore } from '@/stores/workspace'
import { useUiStore } from '@/stores/ui'

describe('Vue components with @vue/test-utils and jsdom', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('mounts the complete application and loads Blink on mount', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('ArduinoBlock')
    expect(wrapper.text()).toContain('Simulateur Arduino')
    expect(useWorkspaceStore(pinia).blockCount).toBe(7)
    expect(wrapper.findAll('[data-block-id]')).toHaveLength(7)
  })
  it('adds blocks through the palette and updates generated code', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const workspace = useWorkspaceStore(pinia)
    await wrapper.find('[data-palette-key="delay"]').trigger('click')
    expect(workspace.blockCount).toBe(8)
    await wrapper.find('#tab-btn-code').trigger('click')
    expect(wrapper.find('#code-output').text()).toContain('delay(1000);')
  })
  it('filters the palette by category', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    useUiStore(pinia).category = 'display'
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-palette-key="matrix_custom"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="delay"]').exists()).toBe(false)
  })
  it('toggles independent LED matrix pixels', async () => {
    const grid = Array(64).fill(0)
    const wrapper = mount(MatrixEditor, { props: { modelValue: grid } })
    await wrapper.findAll('[aria-pressed]')[0]?.trigger('click')
    const emissions = wrapper.emitted('update:modelValue')
    expect(emissions?.[0]?.[0]).toHaveProperty('0', 1)
    expect(grid[0]).toBe(0)
  })
  it('opens the add-child dialog', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const button = wrapper.findAll('button').find(b => b.text().includes('Ajouter une instruction à l\'intérieur'))
    await button?.trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
  })
  it('preserves the semantic colors of all 11 block types', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const workspace = useWorkspaceStore(pinia)
    const cases = [
      ['setup', 'setup'], ['loop', 'loop'],
      ['pin_mode', 'io'], ['digital_write', 'io'], ['analog_write', 'io'],
      ['delay', 'delay'], ['serial_begin', 'serial'], ['serial_print', 'serial'],
      ['servo_write', 'servo'], ['matrix_draw', 'matrix'], ['matrix_custom', 'matrix'],
    ] as const
    for (const [key, color] of cases) {
      expect(wrapper.find(`[data-palette-key="${key}"]`).attributes('data-color')).toBe(color)
      const id = workspace.addBlock(key)
      await wrapper.vm.$nextTick()
      expect(wrapper.find(`[data-block-id="${id}"]`).attributes('data-color')).toBe(color)
    }
  })

  it('keeps the original workspace structure with CSS Modules', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('aside')).toHaveLength(2)
    expect(wrapper.find('#workspace').exists()).toBe(true)
    expect(wrapper.find('#workspace-blocks').exists()).toBe(true)
    expect(wrapper.find('main > div').exists()).toBe(true)
    expect(wrapper.find('[data-block-id="d1"]').attributes('data-color')).toBe('io')
  })
})
