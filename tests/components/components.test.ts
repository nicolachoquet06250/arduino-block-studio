import './nuxtAutoImport'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import App from '~/pages/editor.vue'
import MatrixEditor from '~/components/MatrixEditor.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useUiStore } from '~/stores/ui'
import { blockDefinitions, categories, categoryFamilies } from '#shared/data/blocks'

describe('Vue components with @vue/test-utils and jsdom', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('mounts the complete application and loads Blink on mount', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const brand = wrapper.find('[aria-label="Arduino Block Studio"]')
    expect(brand.exists()).toBe(true)
    expect(brand.text()).toContain('Arduino Block')
    expect(brand.text()).toContain('Studio')
    expect(brand.find('img').attributes('src')).toContain('/brand/pictogramme.webp')
    expect(brand.find('img').attributes('alt')).toBe('')
    const footer = wrapper.get('[data-desktop-palette] + footer')
    expect(footer.text()).toContain('By Nicolas Choquet | nicovers06.fr')
    expect(footer.text()).toContain(`© ${new Date().getFullYear()} - Arduino Block Studio`)
    expect(footer.findAll('a').map(link => link.attributes('href'))).toEqual([
      'https://nicovers06.fr',
      'https://www.linkedin.com/in/nicolas-choquet-23323993',
      'https://github.com/nicolachoquet06250/arduino-block-studio',
      'https://github.com/nicolachoquet06250',
      // Pages légales brouillon (SPEC-80) dans le footer unique.
      '/mentions-legales',
      '/cgv',
      '/confidentialite',
    ])
    expect(footer.get('a[href="https://github.com/nicolachoquet06250"]').text()).toBe('nicolachoquet06250')
    expect(wrapper.text()).toContain('Simulateur Arduino')
    expect(useWorkspaceStore(pinia).blockCount).toBe(7)
    expect(wrapper.findAll('[data-block-id]')).toHaveLength(7)
  })
  it('adds blocks through the palette and updates generated code', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const workspace = useWorkspaceStore(pinia)
    useUiStore(pinia).category = 'timing'
    await wrapper.vm.$nextTick()
    await wrapper.find('[data-palette-key="delay"]').trigger('click')
    expect(workspace.blockCount).toBe(8)
    await wrapper.find('#tab-btn-code').trigger('click')
    expect(wrapper.find('#code-output').text()).toContain('delay(1000);')
  })
  it('filters the palette by category', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    await wrapper.get('button[aria-label="Déplier le panneau Palette"]').trigger('click')
    const browse = wrapper.get('button[aria-controls="palette-categories"]')
    const navigation = wrapper.get('nav[aria-label="Catégories"]')
    for (const family of navigation.findAll('button[aria-expanded="false"]')) {
      await family.trigger('click')
    }
    for (const category of categories) {
      if (browse.attributes('aria-expanded') === 'false') await browse.trigger('click')
      const option = navigation.findAll('button').find(button => button.text() === category.label)
      expect(option?.isVisible(), category.label).toBe(true)
      await option!.trigger('click')
      expect(browse.attributes('aria-expanded')).toBe('false')
      const expected = Object.entries(blockDefinitions)
        .filter(([key, def]) => key !== 'function_def' && def.category === category.key)
        .map(([key]) => key)
      const visible = wrapper.findAll('[data-palette-key]').map(card => card.attributes('data-palette-key'))
      expect(visible, category.label).toEqual(expected)
    }
  })
  it('assigns each of the 75 block definitions to exactly one of 20 categories in five families', () => {
    expect(categoryFamilies).toHaveLength(5)
    expect(categories).toHaveLength(20)
    expect(Object.keys(blockDefinitions)).toHaveLength(75)
    expect(new Set(categories.map(category => category.key)).size).toBe(20)
    expect(new Set(categoryFamilies.map(family => family.key)).size).toBe(5)
    for (const definition of Object.values(blockDefinitions)) {
      const category = categories.find(category => category.key === definition.category)
      expect(category, definition.title).toBeDefined()
      expect(categoryFamilies.some(family => family.key === category?.family)).toBe(true)
    }
    expect(blockDefinitions.function_def.category).toBe('functions')
  })

  it('searches globally by title, keyword, accent and category irrespective of current selection', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const ui = useUiStore(pinia)
    ui.category = 'led'
    const search = wrapper.find('input[aria-label="Rechercher un bloc"]')
    await search.setValue('LED')
    expect(wrapper.get('[data-palette-key="pin_mode"]').text()).toBe('Configurer Broche — 13 · OUTPUT')
    expect(wrapper.get('[data-palette-key="digital_write"]').text()).toBe('Écrire — broche 13 · HIGH')
    await search.setValue('1000 attendre')
    expect(wrapper.get('[data-palette-key="delay"]').text()).toBe('Attendre — 1000 ms')
    await search.setValue('operateur gauche')
    expect(wrapper.get('[data-palette-key="if"]').text()).toBe('Si — entrée gauche / opérateur / entrée droite')
    await wrapper.findAll('nav[aria-label="Catégories"] button').find(button => button.text() === 'Logique')!.trigger('click')
    expect(ui.paletteSearch).toBe('')
    expect(ui.category).toBe('conditions')
    expect(wrapper.find('[data-palette-key="else_if"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="op_add"]').exists()).toBe(false)
    ui.category = 'led'
    await search.setValue('PWM')
    expect(wrapper.find('[data-palette-key="analog_write"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="matrix_draw"]').exists()).toBe(false)
    await search.setValue('I²C')
    expect(wrapper.find('[data-palette-key="lcd_i2c"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="i2c_bus"]').exists()).toBe(true)
    await search.setValue('moteur')
    expect(wrapper.find('[data-palette-key="servo_write"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="dc_motor"]').exists()).toBe(true)
    await search.setValue('inexistant-abc')
    expect(wrapper.findAll('[role="status"]').some(el => el.text().includes('Aucun bloc'))).toBe(true)
    await wrapper.find('button[aria-label="Effacer la recherche"]').trigger('click')
    expect(ui.paletteSearch).toBe('')
    expect(wrapper.find('[data-palette-key="matrix_draw"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="analog_write"]').exists()).toBe(false)
    expect(wrapper.find('[data-palette-key="function_def"]').exists()).toBe(false)
  })

  it('expands families and manages persistent favorites independently from block cards', async () => {
    localStorage.clear()
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const familyButton = wrapper.findAll('button').find(button => button.text().includes('Matériel & contrôle'))
    expect(familyButton?.attributes('aria-expanded')).toBe('false')
    await familyButton!.trigger('click')
    expect(familyButton?.attributes('aria-expanded')).toBe('true')
    const ui = useUiStore(pinia)
    ui.category = 'timing'
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-palette-key="delay"]').exists()).toBe(true)
    expect(wrapper.find('[data-palette-key="servo_write"]').exists()).toBe(false)
    await wrapper.find('[aria-label="Gérer les favoris"]').trigger('click')
    const favorite = wrapper.find('[aria-label="Ajouter aux favoris : Attendre (Pause)"]')
    expect(favorite.exists()).toBe(true)
    await favorite.trigger('click')
    expect(ui.favorites).toContain('delay')
    await wrapper.findAll('nav[aria-label="Catégories"] button').find(button => button.text() === 'Favoris')!.trigger('click')
    expect(ui.category).toBe('favorites')
    expect(wrapper.find('[data-palette-key="delay"]').isVisible()).toBe(true)
    expect(wrapper.find('[data-palette-key="servo_write"]').exists()).toBe(false)
    expect(JSON.parse(localStorage.getItem('arduino-block-studio:palette-favorites:v1') ?? '[]')).toContain('delay')
    expect(JSON.parse(localStorage.getItem('arduino-block-studio:palette-families:v1') ?? '[]')).toContain('hardware')
    expect(wrapper.find('[data-palette-key="delay"]').attributes('data-color')).toBe('delay')
  })

  it('collapses and restores the desktop palette without destroying its blocks or changing mobile drawers', async () => {
    const pinia = createPinia()
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()
    const layout = wrapper.find('[data-desktop-palette]')
    const desktopToggle = wrapper.find('button[aria-controls="mobile-palette"][aria-label="Déplier le panneau Palette"]')
    expect(layout.attributes('data-desktop-palette')).toBe('closed')
    expect(desktopToggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.findAll('[data-palette-key]').length).toBe(0)
    expect(wrapper.find('#palette-container').text()).toContain('Sélectionnez une catégorie')
    const blockCount = useWorkspaceStore(pinia).blockCount

    await desktopToggle.trigger('click')
    expect(layout.attributes('data-desktop-palette')).toBe('open')
    expect(wrapper.find('button[aria-label="Replier le panneau Palette"]').attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('#mobile-palette').exists()).toBe(true)
    expect(wrapper.findAll('[data-palette-key]').length).toBe(0)
    expect(useWorkspaceStore(pinia).blockCount).toBe(blockCount)

    // The touch drawer state is independent from the desktop collapse state.
    const mobileToggle = wrapper.find('button[aria-label="Afficher la palette de blocs"]')
    await mobileToggle.trigger('click')
    expect(mobileToggle.attributes('aria-expanded')).toBe('true')
    expect(layout.attributes('data-desktop-palette')).toBe('open')
    await wrapper.find('button[aria-label="Fermer les panneaux"]').trigger('click')
    expect(mobileToggle.attributes('aria-expanded')).toBe('false')

    await wrapper.find('button[aria-label="Replier le panneau Palette"]').trigger('click')
    expect(layout.attributes('data-desktop-palette')).toBe('closed')
    expect(wrapper.find('button[aria-label="Déplier le panneau Palette"]').attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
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
      useUiStore(pinia).category = blockDefinitions[key].category
      await wrapper.vm.$nextTick()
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
    expect(wrapper.find('aside#mobile-palette').exists()).toBe(true)
    expect(wrapper.find('aside#mobile-inspector').exists()).toBe(true)
    expect(wrapper.find('#wiring-components').exists()).toBe(false)
    expect(wrapper.find('#workspace').exists()).toBe(true)
    expect(wrapper.find('#workspace-blocks').exists()).toBe(true)
    expect(wrapper.find('main > div').exists()).toBe(true)
    expect(wrapper.find('[data-block-id="d1"]').attributes('data-color')).toBe('io')
  })
})
