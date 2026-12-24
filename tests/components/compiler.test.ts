import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import AppHeader from '~/components/AppHeader.vue'
import CompilationModal from '~/components/CompilationModal.vue'
import { useCompilerStore } from '~/stores/compiler'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { compileFirmware, downloadFirmware } from '~/services/firmwareCompiler'
import type { CompileOutput } from 'cpp-compiler'

vi.mock('~/services/firmwareCompiler', async (original) => {
  const actual = await original<typeof import('~/services/firmwareCompiler')>()
  return { ...actual, compileFirmware: vi.fn(), downloadFirmware: vi.fn() }
})
const compileMock = vi.mocked(compileFirmware)
const downloadMock = vi.mocked(downloadFirmware)
const firmware: CompileOutput = {
  board: 'arduino:avr:uno', hex: ':0100000000FF\n:00000001FF\n',
  bin: new Uint8Array([0]), baseAddress: 0, usedBytes: 1,
  flashLimitBytes: 32256, fitsTarget: true, durationMs: 22,
}
function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  // Connecté Découverte : la compilation est un droit de tous les plans.
  useEditorAccessStore(pinia).setConnected('decouverte', false, 'Test')
  const header = mount(AppHeader, { global: { plugins: [pinia] } })
  const modal = mount(CompilationModal, { global: { plugins: [pinia] } })
  const compiler = useCompilerStore(pinia)
  return { header, modal, compiler }
}

beforeEach(() => { compileMock.mockReset(); downloadMock.mockReset() })

describe('Arduino compile button and diagnostics modal', () => {
  it('component: compile button sits immediately beside Simuler without changing the desktop header', () => {
    const { header, modal } = setup()
    const simulate = header.find('#btn-run')
    const compile = header.find('#btn-compile')
    expect(simulate.exists()).toBe(true)
    expect(compile.attributes('aria-label')).toBe('Compiler')
    expect(simulate.element.nextElementSibling).toBe(compile.element)
    header.unmount(); modal.unmount()
  })
  it('component: clicking Compiler opens the dialog, renders build logs and displays HEX and BIN actions', async () => {
    compileMock.mockResolvedValue(firmware)
    const { header, modal, compiler } = setup()
    await header.find('#btn-compile').trigger('click')
    await flushPromises()
    expect(compiler.status).toBe('success')
    expect(modal.find('[role="dialog"][aria-modal="true"]').exists()).toBe(true)
    expect(modal.find('#compilation-logs').text()).toContain('Flash : 1 / 32256 octets')
    expect(modal.text()).toContain('Télécharger .hex')
    expect(modal.text()).toContain('Télécharger .bin')
    expect(downloadMock).not.toHaveBeenCalled()
    const buttons = modal.findAll('button')
    const hex = buttons.find(button => button.text().includes('Télécharger .hex'))
    const bin = buttons.find(button => button.text().includes('Télécharger .bin'))
    expect(hex).toBeDefined()
    expect(bin).toBeDefined()
    await hex!.trigger('click')
    expect(downloadMock).toHaveBeenCalledWith(firmware, 'hex')
    await bin!.trigger('click')
    expect(downloadMock).toHaveBeenCalledWith(firmware, 'bin')
    header.unmount(); modal.unmount()
  })
  it('component: the modal shows the real Worker phase, failed resource URL and stack', async () => {
    compileMock.mockImplementation(async (_source, onLog) => {
      onLog?.('Chargement des modules AVR…')
      throw Object.assign(new Error('Failed to fetch manifest: 404'), {
        stage: 'avr-toolchain',
        workerStack: 'Error: manifest download failed\\n at getManifest',
        diagnostics: ['Ressource demandée : https://example.test/arduino-toolchain/assets/manifest.json'],
      })
    })
    const { header, modal } = setup()
    await header.find('#btn-compile').trigger('click')
    await flushPromises()
    const logs = modal.find('#compilation-logs').text()
    expect(logs).toContain('Chargement des modules AVR')
    expect(logs).toContain('Failed to fetch manifest: 404')
    expect(logs).toContain('Étape signalée par le Worker : avr-toolchain')
    expect(logs).toContain('Ressource demandée : https://example.test/arduino-toolchain/assets/manifest.json')
    expect(logs).toContain('Pile d’erreur du Worker')
    expect(modal.find('[role="status"]').text()).toContain('Échec')
    expect(downloadMock).not.toHaveBeenCalled()
    header.unmount(); modal.unmount()
  })

  it('component: active compilation disables the button and shows a progress state', async () => {
    let complete!: (value: CompileOutput) => void
    compileMock.mockImplementation(() => new Promise(resolve => { complete = resolve }))
    const { header, modal } = setup()
    await header.find('#btn-compile').trigger('click')
    expect(header.find('#btn-compile').attributes('disabled')).toBeDefined()
    expect(modal.find('[role="status"]').text()).toContain('Compilation en cours')
    expect(modal.find('button').text()).not.toContain('Télécharger')
    complete(firmware)
    await flushPromises()
    expect(header.find('#btn-compile').attributes('disabled')).toBeUndefined()
    header.unmount(); modal.unmount()
  })
  it('component: compilation errors expose backend diagnostics and forbid firmware downloads', async () => {
    compileMock.mockRejectedValue(new Error('cc1plus: sketch.cpp:8: unknown symbol'))
    const { header, modal } = setup()
    await header.find('#btn-compile').trigger('click')
    await flushPromises()
    expect(modal.find('[role="status"]').text()).toContain('Échec')
    expect(modal.find('#compilation-logs').text()).toContain('unknown symbol')
    expect(modal.text()).not.toContain('Télécharger .hex')
    expect(downloadMock).not.toHaveBeenCalled()
    await modal.find('button[aria-label="Fermer la compilation"]').trigger('click')
    expect(modal.find('[role="dialog"]').exists()).toBe(false)
    header.unmount(); modal.unmount()
  })

  it('component: network failures show retry with a left icon and rerun compilation', async () => {
    compileMock.mockRejectedValueOnce(new Error('cc1plus setup failed: Failed to fetch /fs/sysroot/avr/include/avr/io.h: 503'))
      .mockResolvedValueOnce(firmware)
    const { header, modal, compiler } = setup()
    await header.find('#btn-compile').trigger('click')
    await flushPromises()
    expect(compiler.status).toBe('error')
    const retry = modal.find('#btn-compile-retry')
    expect(retry.exists()).toBe(true)
    expect(retry.text()).toContain('Réessayer')
    expect(retry.find('i.fa-rotate-right').exists()).toBe(true)
    expect(retry.element.firstElementChild?.tagName).toBe('I')
    await retry.trigger('click')
    await flushPromises()
    expect(compileMock).toHaveBeenCalledTimes(2)
    expect(compiler.status).toBe('success')
    expect(modal.find('#btn-compile-retry').exists()).toBe(false)
    expect(modal.text()).toContain('Télécharger .hex')
    header.unmount(); modal.unmount()
  })

  it('component: retry action stays hidden for permanent asset and C++ errors', async () => {
    compileMock.mockRejectedValueOnce(new Error('Failed to fetch manifest: 404'))
      .mockRejectedValueOnce(new Error('cc1plus failed: invalid C++ expression'))
    const { header, modal } = setup()
    await header.find('#btn-compile').trigger('click')
    await flushPromises()
    expect(modal.find('#btn-compile-retry').exists()).toBe(false)
    await header.find('#btn-compile').trigger('click')
    await flushPromises()
    expect(modal.find('#btn-compile-retry').exists()).toBe(false)
    header.unmount(); modal.unmount()
  })

})
