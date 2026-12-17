import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import ProjectsModal from '~/components/ProjectsModal.vue'
import CompilationModal from '~/components/CompilationModal.vue'
import { useProjectsStore } from '~/stores/projects'
import { useCompilerStore } from '~/stores/compiler'
import { useEditorAccessStore } from '~/stores/editorAccess'

const SKETCH_WITH_UNTRANSLATABLE = `#include <Arduino.h>
void setup() {
  pinMode(13, OUTPUT);
  delayMicroseconds(800);
}
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
}
`

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

function mountProjectsModal() {
  const pinia = createPinia()
  setActivePinia(pinia)
  // Connecté Maker : import .ino/.hex réservé Maker+.
  useEditorAccessStore(pinia).setConnected('maker', false, 'Test')
  const projects = useProjectsStore()
  projects.initialize()
  projects.open = true
  const modal = mount(ProjectsModal, { global: { plugins: [pinia] } })
  return { pinia, projects, modal }
}

async function chooseFile(modal: VueWrapper, selector: string, file: File) {
  const input = modal.find(selector)
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  await flushPromises()
  await nextTick()
}

/** jsdom ne fournit pas `Blob.text()` : on le simule sur l'instance de test. */
function testFile(name: string, content: string): File {
  const file = new File([content], name, { type: 'text/plain' })
  Object.assign(file, { text: () => Promise.resolve(content) })
  return file
}

describe('SPEC-66 / SPEC-67: import à la création de projet', () => {
  it('component: project creation modal offers ino and hex import choices', async () => {
    const { projects, modal } = mountProjectsModal()
    await nextTick()
    expect(modal.find('[role="dialog"]').exists()).toBe(true)
    const ino = modal.find('#project-import-ino')
    const hex = modal.find('#project-import-hex')
    expect(ino.exists()).toBe(true)
    expect(ino.text()).toContain('Importer un fichier .ino')
    expect(hex.exists()).toBe(true)
    expect(hex.text()).toContain('Importer un fichier .hex')
    // Les choix sont dans la zone de création, à côté de « projet vide ».
    expect(modal.find('#project-create').exists()).toBe(true)
    const dialog = modal.find('section[role="dialog"]')
    expect(dialog.text()).toContain('Nouveau projet')
    expect(dialog.text()).toContain('Importer un fichier .ino')
    // Aucun projet n'est créé par la simple présence des choix.
    expect(projects.projects).toHaveLength(1)
    modal.unmount()
  })

  it('component: import preview shows the report before creating the project', async () => {
    const { projects, modal } = mountProjectsModal()
    await nextTick()
    await chooseFile(modal, 'input[aria-label="Importer un fichier .ino"]',
      testFile('clignotant.ino', SKETCH_WITH_UNTRANSLATABLE))
    const preview = modal.find('#import-preview')
    expect(preview.exists()).toBe(true)
    expect(preview.text()).toContain('blocs reconstruits')
    expect(preview.text()).toContain('delayMicroseconds')
    expect(preview.find('[aria-label="Lignes non traduisibles"]').exists()).toBe(true)
    expect(preview.text()).toContain('Ligne 4')
    expect(modal.find('#import-confirm').exists()).toBe(true)
    expect(modal.find('#import-cancel').exists()).toBe(true)
    // Le projet n'est créé qu'après confirmation explicite face au rapport.
    expect(projects.projects).toHaveLength(1)
    await modal.find('#import-cancel').trigger('click')
    await nextTick()
    expect(modal.find('#import-preview').exists()).toBe(false)
    expect(projects.projects).toHaveLength(1)
    await chooseFile(modal, 'input[aria-label="Importer un fichier .ino"]',
      testFile('clignotant.ino', SKETCH_WITH_UNTRANSLATABLE))
    expect(modal.find('#import-preview').exists()).toBe(true)
    await modal.find('#import-confirm').trigger('click')
    await nextTick()
    expect(projects.projects).toHaveLength(2)
    expect(projects.activeProject?.name).toBe('clignotant')
    expect(modal.find('#import-preview').exists()).toBe(false)
    expect(modal.text()).toContain('Projet importé depuis clignotant.ino')
    modal.unmount()
  })

  it('component: compilation modal offers the opt-in block model embedding', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const compiler = useCompilerStore()
    expect(compiler.embedModel).toBe(false)
    compiler.open = true
    const modal = mount(CompilationModal, { global: { plugins: [pinia] } })
    await nextTick()
    const checkbox = modal.find('#embed-model')
    expect(checkbox.exists()).toBe(true)
    expect((checkbox.element as HTMLInputElement).checked).toBe(false)
    expect(modal.text()).toContain('Inclure le modèle de blocs dans le firmware')
    await checkbox.setValue(true)
    expect(compiler.embedModel).toBe(true)
    // Choix par compilation, non persistant : décoché à chaque fermeture.
    compiler.close()
    await nextTick()
    expect(compiler.embedModel).toBe(false)
    compiler.open = true
    await nextTick()
    expect((modal.find('#embed-model').element as HTMLInputElement).checked).toBe(false)
    modal.unmount()
  })
})
