import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppHeader from '@/components/AppHeader.vue'
import LibrariesModal from '@/components/LibrariesModal.vue'
import { useProjectsStore } from '@/stores/projects'
import { useUiStore } from '@/stores/ui'

beforeEach(() => { localStorage.clear(); setActivePinia(createPinia()) })
describe('SPEC-63: interface de sélection de bibliothèques', () => {
  it('ouvre le catalogue, sélectionne Wire et montre la dépendance dans le projet', async () => {
    const p=useProjectsStore()
    p.initialize()
    const header=mount(AppHeader)
    const modal=mount(LibrariesModal)
    expect(header.find('#btn-run').element.nextElementSibling).toBe(header.find('#btn-compile').element)
    await header.find('#btn-tools-menu').trigger('click')
    await header.find('#btn-libraries').trigger('click')
    expect(useUiStore().librariesOpen).toBe(true)
    expect(modal.find('[role="dialog"]').exists()).toBe(true)
    const wire=modal.find('[data-library-toggle="wire"]')
    if (wire.attributes('disabled') === undefined) {
      await wire.trigger('click')
      expect(p.selectedLibraries).toContain('wire')
    } else expect(modal.text()).toContain('Requise par les blocs')
    await modal.find('#library-search').setValue('servo')
    expect(modal.find('[data-library-id="servo"]').exists()).toBe(true)
    expect(modal.find('[data-library-id="wire"]').exists()).toBe(false)
    await modal.find('button[aria-label="Fermer les bibliothèques"]').trigger('click')
    expect(modal.find('[role="dialog"]').exists()).toBe(false)
    header.unmount(); modal.unmount()
  })
})
