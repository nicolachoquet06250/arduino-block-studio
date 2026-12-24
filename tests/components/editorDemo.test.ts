import { useCodeExport } from '~/composables/useCodeExport'
import { useWorkspaceStore } from '~/stores/workspace'
import { PROJECTS_STORAGE_KEY } from '~/services/projects'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import AppHeader from '~/components/AppHeader.vue'
import CompilationModal from '~/components/CompilationModal.vue'
import ProjectsModal from '~/components/ProjectsModal.vue'
import { useCompilerStore } from '~/stores/compiler'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useProjectsStore } from '~/stores/projects'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { compileFirmware } from '~/services/firmwareCompiler'

vi.mock('~/services/firmwareCompiler', async (original) => {
  const actual = await original<typeof import('~/services/firmwareCompiler')>()
  return { ...actual, compileFirmware: vi.fn(), downloadFirmware: vi.fn() }
})
const compileMock = vi.mocked(compileFirmware)

function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const access = useEditorAccessStore(pinia)
  const header = mount(AppHeader, { global: { plugins: [pinia] } })
  const modal = mount(CompilationModal, { global: { plugins: [pinia] } })
  return { pinia, access, header, modal, compiler: useCompilerStore(pinia), usb: useUsbUploaderStore(pinia) }
}

beforeEach(() => { compileMock.mockReset(); localStorage.clear() })

describe('éditeur démo déconnecté et droits par plan', () => {
  it('COMP-DEMO-01: demo disables compile and USB buttons with a clear message', async () => {
    const { access, header, modal, compiler, usb } = setup()
    usb.supported = true
    access.setDemo()
    await header.vm.$nextTick()
    expect(header.get('#btn-compile').attributes('disabled')).toBeDefined()
    expect(header.get('#btn-compile').attributes('title')).toMatch(/Mode démo/)
    expect(header.get('#btn-usb').attributes('disabled')).toBeDefined()
    compiler.open = true
    await modal.vm.$nextTick()
    expect(modal.text()).toMatch(/Mode démo : la compilation et le téléversement sont désactivés/)
    expect(modal.get('#btn-compile-modal').attributes('disabled')).toBeDefined()
    expect(modal.get('#btn-upload').attributes('disabled')).toBeDefined()
    header.unmount(); modal.unmount()
  })

  it('COMP-DEMO-02: demo store guards refuse compile and upload even when called directly', async () => {
    const { access, header, modal, compiler, usb } = setup()
    access.setDemo()
    await compiler.compile()
    expect(compileMock).not.toHaveBeenCalled()
    expect(compiler.status).toBe('idle')
    expect(await usb.upload()).toBe(false)
    expect(usb.canUpload).toBe(false)
    expect(await usb.choosePort()).toBe(false)
    const projects = useProjectsStore()
    const workspace = useWorkspaceStore()
    localStorage.setItem(PROJECTS_STORAGE_KEY, 'archive existante')
    expect(projects.initialize()).toBe(true)
    workspace.addBlock('delay')
    expect(projects.addWiringDevice('led')).toBeTruthy()
    expect(projects.exportCurrent()).toBeNull()
    expect(localStorage.getItem(PROJECTS_STORAGE_KEY)).toBe('archive existante')
    const write = vi.fn()
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: write } })
    try {
      const exporter = useCodeExport()
      await exporter.copyCode('void loop() {}')
      exporter.downloadCode('void loop() {}')
      expect(write).not.toHaveBeenCalled()
      expect(download).not.toHaveBeenCalled()
    } finally {
      download.mockRestore()
      if (original) Object.defineProperty(navigator, 'clipboard', original)
      else Reflect.deleteProperty(navigator, 'clipboard')
    }
    projects.leaveEditor()
    expect(workspace.blocks).toHaveLength(0)
    expect(projects.projects).toHaveLength(0)
    header.unmount(); modal.unmount()
  })

  it('COMP-DEMO-03: connected Découverte can compile but sketch import stays Maker+', async () => {
    const { pinia, access, header, modal, compiler } = setup()
    access.setConnected('decouverte', false, 'Élève')
    await header.vm.$nextTick()
    expect(header.get('#btn-compile').attributes('disabled')).toBeUndefined()
    expect(header.get('#btn-usb').attributes('disabled')).toBeUndefined()
    expect(access.rights.importSketch).toBe(false)
    const projects = useProjectsStore(pinia)
    projects.initialize()
    projects.open = true
    const projectsModal = mount(ProjectsModal, { global: { plugins: [pinia] } })
    // Un seul bouton/champ d'import .ino/.hex, désactivé en Découverte.
    expect(projectsModal.get('#project-import-sketch').attributes('disabled')).toBeDefined()
    expect(projectsModal.findAll('input[accept=".ino,.hex"]')).toHaveLength(1)
    expect(projectsModal.text()).toMatch(/réservé aux plans Maker et Classe & Pro/)
    expect(compiler.status).toBe('idle')
    projectsModal.unmount(); header.unmount(); modal.unmount()
  })

  it('COMP-DEMO-04: connected Maker gets sketch import, owner is unlimited', async () => {
    const { pinia, access, header, modal } = setup()
    access.setConnected('maker', false, 'Marie Dupont')
    const projects = useProjectsStore(pinia)
    projects.initialize()
    projects.open = true
    const projectsModal = mount(ProjectsModal, { global: { plugins: [pinia] } })
    expect(projectsModal.get('#project-import-sketch').attributes('disabled')).toBeUndefined()
    expect(access.rights.maxCloudProjects).toBeNull()
    access.setConnected('decouverte', true, 'Nicolas Choquet')
    expect(access.rights).toMatchObject({ kind: 'proprietaire', compile: true, upload: true, classes: true })
    projectsModal.unmount(); header.unmount(); modal.unmount()
  })
})
