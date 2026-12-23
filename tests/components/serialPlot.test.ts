import { useEditorAccessStore } from '~/stores/editorAccess'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import RightSidebar from '~/components/RightSidebar.vue'
import { useSerialMonitorStore } from '~/stores/serialMonitor'
import { useUiStore } from '~/stores/ui'

beforeEach(() => {
  setActivePinia(createPinia())
  useEditorAccessStore().setConnected('decouverte', false)
})
describe('SPEC-59: interface de courbes série', () => {
  it('affiche les courbes reçues et la sélection des séries dans l’inspecteur', async () => {
    const sidebar = mount(RightSidebar)
    const monitor = useSerialMonitorStore()
    const ui = useUiStore()
    await sidebar.find('#tab-btn-plot').trigger('click')
    expect(ui.rightTab).toBe('plot')
    expect(sidebar.find('#serial-plot').text()).toContain('Aucune mesure numérique')
    monitor.append('in','temp:24;hum:60')
    monitor.append('in','temp:25;hum:61')
    await nextTick()
    expect(sidebar.find('#serial-plot svg[role="img"]').exists()).toBe(true)
    expect(sidebar.findAll('#serial-plot polyline')).toHaveLength(2)
    expect(sidebar.find('#plot-export').attributes('disabled')).toBeUndefined()
    await sidebar.find('input[aria-label="Afficher hum"]').setValue(false)
    expect(sidebar.findAll('#serial-plot polyline')).toHaveLength(1)
    sidebar.unmount()
  })
})
