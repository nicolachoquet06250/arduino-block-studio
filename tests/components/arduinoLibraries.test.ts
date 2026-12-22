import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppHeader from '~/components/AppHeader.vue'
import LibrariesModal from '~/components/LibrariesModal.vue'
import { useProjectsStore } from '~/stores/projects'
import { useUiStore } from '~/stores/ui'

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
    await modal.get('#library-search').setValue('i2c')
    expect(modal.findAll('[data-library-id]')).toHaveLength(1)
    expect(modal.get('[data-library-toggle="wire"]').attributes('aria-pressed')).toBe('true')
    await modal.get('#library-search').setValue('ecrans')
    expect(modal.get('[data-library-id="wire"]').text()).toContain('Wire.h')
    await modal.get('#library-search').setValue('Servo.h')
    expect(modal.find('[data-library-id="servo"]').exists()).toBe(true)
    expect(modal.find('[data-library-id="wire"]').exists()).toBe(false)
    await modal.find('button[aria-label="Fermer les bibliothèques"]').trigger('click')
    expect(modal.find('[role="dialog"]').exists()).toBe(false)
    await header.get('#btn-tools-menu').trigger('click')
    await header.get('#btn-libraries').trigger('click')
    await modal.get('dialog').trigger('cancel')
    expect(useUiStore().librariesOpen).toBe(false)
    header.unmount(); modal.unmount()
  })
})
