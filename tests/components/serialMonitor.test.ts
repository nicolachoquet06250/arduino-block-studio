import { useEditorAccessStore } from '~/stores/editorAccess'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import RightSidebar from '~/components/RightSidebar.vue'
import { useUiStore } from '~/stores/ui'

beforeEach(() => {
  setActivePinia(createPinia())
  useEditorAccessStore().setConnected('decouverte', false)
})

describe('SPEC-58: panneau série physique', () => {
  it('intègre un onglet USB distinct de la simulation et du C++', async () => {
    const panel = mount(RightSidebar)
    const ui = useUiStore()
    expect(panel.find('#tab-btn-sim').exists()).toBe(true)
    expect(panel.find('#tab-btn-code').exists()).toBe(true)
    await panel.find('#tab-btn-serial').trigger('click')
    expect(ui.rightTab).toBe('serial')
    expect(panel.find('#serial-monitor').exists()).toBe(true)
    expect(panel.find('#serial-log').exists()).toBe(true)
    panel.unmount()
  })
})
