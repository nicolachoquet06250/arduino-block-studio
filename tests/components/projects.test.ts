import { useEditorAccessStore } from '~/stores/editorAccess'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppHeader from '~/components/AppHeader.vue'
import ProjectsModal from '~/components/ProjectsModal.vue'
import { useProjectsStore } from '~/stores/projects'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('SPEC-56: interface de gestion des projets', () => {
  it('ouvre la modale depuis le header sans déplacer Simuler et Compiler', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    useEditorAccessStore().setConnected('decouverte', false)
    const projects = useProjectsStore()
    projects.initialize()
    const header = mount(AppHeader, { global: { plugins: [pinia] } })
    const modal = mount(ProjectsModal, { global: { plugins: [pinia] } })
    const run = header.find('#btn-run')
    const compile = header.find('#btn-compile')
    expect(run.element.nextElementSibling).toBe(compile.element)
    expect(modal.find('[role="dialog"]').exists()).toBe(false)
    await header.find('#btn-project-menu').trigger('click')
    await header.find('#btn-projects').trigger('click')
    expect(modal.find('[role="dialog"]').exists()).toBe(true)
    expect(modal.find('#projects-title').text()).toContain('Mes projets')
    await modal.find('#project-new-name').setValue('Test UI')
    await modal.find('form').trigger('submit')
    expect(modal.text()).toContain('Test UI')
    expect(projects.projects).toHaveLength(2)
    await modal.find('button[aria-label="Fermer les projets"]').trigger('click')
    expect(modal.find('[role="dialog"]').exists()).toBe(false)
    modal.unmount()
    header.unmount()
  })
})
