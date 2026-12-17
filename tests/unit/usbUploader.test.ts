import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { CompileOutput } from 'cpp-compiler'
import { useCompilerStore } from '~/stores/compiler'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useWorkspaceStore } from '~/stores/workspace'
import { generateArduinoCode } from '~/services/arduinoCode'
import { getWebSerial, uploadUnoFirmware } from '~/services/unoSerial'
import type { UnoSerial, UnoSerialPort } from '~/services/unoSerial'

vi.mock('~/services/unoSerial', async original => ({
  ...await original<typeof import('~/services/unoSerial')>(),
  getWebSerial: vi.fn(),
  uploadUnoFirmware: vi.fn(),
}))
const serialMock = vi.mocked(getWebSerial)
const flashMock = vi.mocked(uploadUnoFirmware)
const firmware: CompileOutput = {
  board: 'arduino:avr:uno', hex: ':0100000000FF\n:00000001FF\n',
  bin: new Uint8Array([0]), baseAddress: 0, usedBytes: 1,
  flashLimitBytes: 32256, fitsTarget: true, durationMs: 3, stderr: [],
}
function fakePort(vendor = 0x2341): UnoSerialPort {
  return {
    getInfo: () => ({ usbVendorId: vendor, usbProductId: 0x0043 }),
    open: vi.fn(), close: vi.fn(), setSignals: vi.fn(),
    readable: null, writable: null,
  }
}
let granted: UnoSerialPort[]
let port: UnoSerialPort
let serial: UnoSerial
let listeners: Map<string, (event: Event) => void>

function prepared() {
  const compiler = useCompilerStore()
  const workspace = useWorkspaceStore()
  compiler.status = 'success'
  compiler.result = firmware
  compiler.compiledSource = generateArduinoCode(workspace.blocks)
  return { compiler, workspace }
}

beforeEach(() => {
  setActivePinia(createPinia())
  useEditorAccessStore().setConnected('decouverte', false, 'Test')
  port = fakePort()
  granted = []
  listeners = new Map()
  serial = {
    getPorts: vi.fn(async () => granted),
    requestPort: vi.fn(async () => { granted = [port]; return port }),
    addEventListener: vi.fn((type, cb) => { listeners.set(type, cb) }),
    removeEventListener: vi.fn((type) => { listeners.delete(type) }),
  }
  serialMock.mockReset().mockReturnValue(serial)
  flashMock.mockReset().mockResolvedValue({
    bytesWritten: 128, pagesWritten: 1, pagesVerified: 1, durationMs: 125,
  })
})

describe('Web Serial USB upload store', () => {
  it('USB-U09: browser without Web Serial is reported as unsupported without requesting a port', async () => {
    serialMock.mockReturnValue(null)
    const store = useUsbUploaderStore()
    await store.startWatching()
    expect(store.supported).toBe(false)
    expect(await store.choosePort()).toBe(false)
    expect(store.connectionError).toContain('Web Serial indisponible')
    expect(store.canUpload).toBe(false)
  })

  it('USB-U10: detects already authorized Uno ports without requiring a new permission prompt', async () => {
    granted = [port]
    const store = useUsbUploaderStore()
    await store.startWatching()
    expect(store.selected).toBe(port)
    expect(store.portLabel).toContain('Uno R3')
    expect(serial.requestPort).not.toHaveBeenCalled()
    store.stopWatching()
    expect(listeners.size).toBe(0)
  })

  it('USB-U11: user gesture requests a USB port only on explicit selection', async () => {
    const store = useUsbUploaderStore()
    await store.startWatching()
    expect(store.selected).toBeNull()
    expect(serial.requestPort).not.toHaveBeenCalled()
    expect(await store.choosePort()).toBe(true)
    expect(serial.requestPort).toHaveBeenCalledOnce()
    expect(store.selected).toBe(port)
  })

  it('USB-U12: hot-plug and unplug update the selected device and permission state', async () => {
    const store = useUsbUploaderStore()
    await store.startWatching()
    granted = [port]
    listeners.get('connect')?.(new Event('connect'))
    await store.refresh()
    expect(store.selected).toBe(port)
    granted = []
    listeners.get('disconnect')?.(new Event('disconnect'))
    await store.refresh()
    expect(store.selected).toBeNull()
    expect(store.connectionError).toContain('débranchée')
  })

  it('USB-U13: upload is forbidden before compilation and when the workspace changed afterwards', async () => {
    const store = useUsbUploaderStore()
    await store.choosePort()
    expect(store.canUpload).toBe(false)
    expect(await store.upload()).toBe(false)
    const { workspace } = prepared()
    expect(store.canUpload).toBe(true)
    workspace.addBlock('delay')
    expect(store.canUpload).toBe(false)
    expect(await store.upload()).toBe(false)
    expect(flashMock).not.toHaveBeenCalled()
  })

  it('USB-U14: uploaded and verified firmware reports progress and a successful installation', async () => {
    prepared()
    const store = useUsbUploaderStore()
    await store.choosePort()
    flashMock.mockImplementation(async (selected, image, update) => {
      expect(selected).toBe(port)
      expect(image).toBe(firmware)
      update?.({ phase: 'write', current: 1, total: 2, message: 'Écriture 1/2' })
      update?.({ phase: 'verify', current: 2, total: 2, message: 'Vérification 2/2' })
      return { bytesWritten: 256, pagesWritten: 2, pagesVerified: 2, durationMs: 142 }
    })
    expect(await store.upload()).toBe(true)
    expect(store.status).toBe('success')
    expect(store.progress).toBe(100)
    expect(store.logs.join('\n')).toContain('2 pages écrites et 2 pages vérifiées')
  })

  it('USB-U15: serial and verification failures display diagnostics, without reporting success', async () => {
    prepared()
    const store = useUsbUploaderStore()
    await store.choosePort()
    flashMock.mockRejectedValue(new Error('Signature AVR non prise en charge'))
    expect(await store.upload()).toBe(false)
    expect(store.status).toBe('error')
    expect(store.logs.join('\n')).toContain('Signature AVR')
    expect(store.progress).not.toBe(100)
  })

  it('USB-U16: repeat uploads are blocked while the first transaction owns the port', async () => {
    prepared()
    const store = useUsbUploaderStore()
    await store.choosePort()
    let finish!: (result: { bytesWritten: number; pagesWritten: number; pagesVerified: number; durationMs: number }) => void
    flashMock.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    const running = store.upload()
    expect(store.uploading).toBe(true)
    expect(await store.upload()).toBe(false)
    expect(flashMock).toHaveBeenCalledOnce()
    finish({ bytesWritten: 128, pagesWritten: 1, pagesVerified: 1, durationMs: 50 })
    expect(await running).toBe(true)
  })
})
