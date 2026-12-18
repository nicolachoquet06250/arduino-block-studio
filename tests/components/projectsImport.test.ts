import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import ProjectsModal from '~/components/ProjectsModal.vue'
import CompilationModal from '~/components/CompilationModal.vue'
import { useProjectsStore } from '~/stores/projects'
import { useCompilerStore } from '~/stores/compiler'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { encodeIntelHex } from '~/services/hexImport'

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
  it('component: project creation modal offers a single ino/hex import field', async () => {
    const { projects, modal } = mountProjectsModal()
    await nextTick()
    expect(modal.find('[role="dialog"]').exists()).toBe(true)
    // Un seul bouton et un seul champ fichier acceptant les deux
    // extensions (demande Nicolas 2026-12-18).
    const button = modal.find('#project-import-sketch')
    expect(button.exists()).toBe(true)
    expect(button.text()).toContain('Importer .ino/.hex')
    expect(modal.find('#project-import-ino').exists()).toBe(false)
    expect(modal.find('#project-import-hex').exists()).toBe(false)
    const fields = modal.findAll('input[accept=".ino,.hex"]')
    expect(fields).toHaveLength(1)
    expect(fields[0]!.attributes('aria-label')).toBe('Importer un fichier .ino ou .hex')
    // Le choix est dans la zone de création, à côté de « projet vide ».
    expect(modal.find('#project-create').exists()).toBe(true)
    const dialog = modal.find('section[role="dialog"]')
    expect(dialog.text()).toContain('Nouveau projet')
    expect(dialog.text()).toContain('Importer .ino/.hex')
    // Aucun projet n'est créé par la simple présence du choix.
    expect(projects.projects).toHaveLength(1)
    modal.unmount()
  })

  it('component: single ino/hex field routes by extension and rejects unsupported extensions', async () => {
    const { projects, modal } = mountProjectsModal()
    await nextTick()
    const field = 'input[aria-label="Importer un fichier .ino ou .hex"]'
    // .hex (firmware sans modèle embarqué) : branche firmware, aperçu
    // avec le message explicite, aucun projet créé.
    await chooseFile(modal, field,
      testFile('firmware.hex', encodeIntelHex(new Uint8Array([0x0C, 0x94, 0x34, 0x00]))))
    expect(modal.find('#import-preview').exists()).toBe(true)
    expect(modal.find('#import-preview').text()).toContain('ne contient pas de modèle de blocs')
    expect(projects.projects).toHaveLength(1)
    await modal.find('#import-cancel').trigger('click')
    await nextTick()
    // Extension non supportée : erreur claire, pas d'aperçu, pas de projet.
    await chooseFile(modal, field, testFile('notes.txt', 'void setup() {} void loop() {}'))
    expect(modal.text()).toContain('Extension non supportée : « .txt ». Choisissez un fichier .ino ou .hex.')
    expect(modal.find('#import-preview').exists()).toBe(false)
    expect(projects.projects).toHaveLength(1)
    // .INO en majuscules : branche sketch, comme .ino.
    await chooseFile(modal, field, testFile('CLIGNOTANT.INO', SKETCH_WITH_UNTRANSLATABLE))
    expect(modal.find('#import-preview').exists()).toBe(true)
    expect(modal.find('#import-preview').text()).toContain('blocs reconstruits')
    modal.unmount()
  })

  it('component: import preview shows the report before creating the project', async () => {
    const { projects, modal } = mountProjectsModal()
    await nextTick()
    await chooseFile(modal, 'input[aria-label="Importer un fichier .ino ou .hex"]',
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
    await chooseFile(modal, 'input[aria-label="Importer un fichier .ino ou .hex"]',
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
