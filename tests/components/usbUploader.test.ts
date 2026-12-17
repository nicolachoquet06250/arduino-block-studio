import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises, mount } from '@vue/test-utils'
import type { CompileOutput } from 'cpp-compiler'
import AppHeader from '~/components/AppHeader.vue'
import CompilationModal from '~/components/CompilationModal.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useCompilerStore } from '~/stores/compiler'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { generateArduinoCode } from '~/services/arduinoCode'
import { getWebSerial, uploadUnoFirmware } from '~/services/unoSerial'
import type { UnoSerial, UnoSerialPort } from '~/services/unoSerial'

vi.mock('~/services/unoSerial', async original => ({
  ...await original<typeof import('~/services/unoSerial')>(),
  getWebSerial: vi.fn(),
  uploadUnoFirmware: vi.fn(),
}))
const mockGetSerial = vi.mocked(getWebSerial)
const mockFlash = vi.mocked(uploadUnoFirmware)
const image: CompileOutput = {
  board: 'arduino:avr:uno', hex: ':0100000000FF\n:00000001FF\n',
  bin: new Uint8Array([0]), baseAddress: 0, usedBytes: 1, flashLimitBytes: 32256,
  fitsTarget: true, durationMs: 1, stderr: [],
}
function mountUi() {
  const pinia = createPinia()
  setActivePinia(pinia)
  useEditorAccessStore(pinia).setConnected('decouverte', false, 'Test')
  const header = mount(AppHeader, { global: { plugins: [pinia] } })
  const modal = mount(CompilationModal, { global: { plugins: [pinia] } })
  return {
    header, modal,
    compiler: useCompilerStore(pinia), usb: useUsbUploaderStore(pinia),
    workspace: useWorkspaceStore(pinia),
  }
}
let port: UnoSerialPort
let serial: UnoSerial
let granted: UnoSerialPort[]
beforeEach(() => {
  port = {
    getInfo: () => ({ usbVendorId: 0x2341, usbProductId: 0x0043 }),
    open: vi.fn(), close: vi.fn(), setSignals: vi.fn(), readable: null, writable: null,
  }
  granted = []
  serial = {
    getPorts: vi.fn(async () => granted),
    requestPort: vi.fn(async () => { granted = [port]; return port }),
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }
  mockGetSerial.mockReset().mockReturnValue(serial)
  mockFlash.mockReset().mockResolvedValue({
    bytesWritten: 128, pagesWritten: 1, pagesVerified: 1, durationMs: 77,
  })
})

describe('USB port controls in compilation modal', () => {
  it('component: USB-C01: header USB indicator opens the existing compilation modal', async () => {
    const { header, modal, compiler } = mountUi()
    expect(header.find('#btn-usb').attributes('aria-label')).toBe('Connecter un Arduino USB')
    await header.find('#btn-usb').trigger('click')
    expect(compiler.open).toBe(true)
    expect(modal.find('#arduino-usb-panel').exists()).toBe(true)
    header.unmount(); modal.unmount()
  })

  it('component: USB-C02: no upload without a compiled firmware and an explicitly authorized serial port', async () => {
    const { header, modal, compiler, usb, workspace } = mountUi()
    compiler.open = true
    await flushPromises()
    expect(modal.find('#btn-upload').attributes('disabled')).toBeDefined()
    await modal.find('#usb-select-port').trigger('click')
    await flushPromises()
    expect(serial.requestPort).toHaveBeenCalledOnce()
    expect(usb.portLabel).toContain('Uno R3')
    expect(modal.find('#btn-upload').attributes('disabled')).toBeDefined()
    compiler.status = 'success'
    compiler.result = image
    compiler.compiledSource = generateArduinoCode(workspace.blocks)
    await flushPromises()
    expect(modal.find('#btn-upload').attributes('disabled')).toBeUndefined()
    header.unmount(); modal.unmount()
  })

  it('component: USB-C03: clicking Téléverser displays progress, logs and successful verification', async () => {
    const { header, modal, compiler, usb, workspace } = mountUi()
    compiler.open = true
    compiler.status = 'success'
    compiler.result = image
    compiler.compiledSource = generateArduinoCode(workspace.blocks)
    await usb.choosePort()
    mockFlash.mockImplementation(async (_port, _image, notify) => {
      notify?.({ phase: 'write', current: 1, total: 1, message: 'Écriture flash : 1/1 pages' })
      notify?.({ phase: 'verify', current: 1, total: 1, message: 'Vérification flash : 1/1 pages' })
      return { pagesWritten: 1, pagesVerified: 1, bytesWritten: 128, durationMs: 10 }
    })
    await flushPromises()
    await modal.find('#btn-upload').trigger('click')
    await flushPromises()
    expect(usb.status).toBe('success')
    expect(modal.find('#usb-upload-progress').attributes('value')).toBe('100')
    expect(modal.find('#usb-upload-logs').text()).toContain('Installation terminée')
    header.unmount(); modal.unmount()
  })

  it('component: USB-C04: stale firmware disables flashing and warns to recompile', async () => {
    const { header, modal, compiler, usb, workspace } = mountUi()
    compiler.open = true
    compiler.status = 'success'
    compiler.result = image
    compiler.compiledSource = generateArduinoCode(workspace.blocks)
    await usb.choosePort()
    workspace.addBlock('delay')
    await flushPromises()
    expect(modal.text()).toContain('Recompile-le avant de téléverser')
    expect(modal.find('#btn-upload').attributes('disabled')).toBeDefined()
    header.unmount(); modal.unmount()
  })

  it('component: USB-C05: unsupported Web Serial is explained without a fake connection', async () => {
    mockGetSerial.mockReturnValue(null)
    const { header, modal, compiler } = mountUi()
    compiler.open = true
    await flushPromises()
    expect(modal.find('#usb-device-status').text()).toContain('Web Serial indisponible')
    expect(modal.find('#usb-select-port').exists()).toBe(false)
    expect(modal.find('#btn-upload').exists()).toBe(false)
    header.unmount(); modal.unmount()
  })
})
