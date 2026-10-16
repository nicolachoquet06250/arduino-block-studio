import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { createArduinoCompiler } from 'cpp-compiler'
import { compileFirmware, downloadFirmware, verifyFirmware } from '@/services/firmwareCompiler'
import type { CompileOutput } from 'cpp-compiler'

vi.mock('cpp-compiler', () => ({ createArduinoCompiler: vi.fn() }))
const mockFactory = vi.mocked(createArduinoCompiler)
const firmware: CompileOutput = {
  board: 'arduino:avr:uno', hex: ':0100000000FF\n:00000001FF\n',
  bin: new Uint8Array([0]), baseAddress: 0, usedBytes: 1,
  flashLimitBytes: 32256, fitsTarget: true, durationMs: 42,
}
beforeEach(() => { mockFactory.mockReset() })
afterEach(() => vi.restoreAllMocks())

describe('real Arduino compiler adapter', () => {
  it('compiler: invokes the local cpp-compiler package with a resolved GitHub Pages asset URL', async () => {
    const compile = vi.fn().mockResolvedValue(firmware)
    mockFactory.mockReturnValue({ compile })
    const source = '#include <Arduino.h>\nvoid setup() {}\nvoid loop() {}'
    await expect(compileFirmware(source)).resolves.toBe(firmware)
    expect(compile).toHaveBeenCalledWith({ board: 'arduino:avr:uno', source })
    const options = mockFactory.mock.calls[0]?.[0]
    expect(options?.assetsBaseUrl).toMatch(/\/arduino-toolchain\/$/)
    expect(new URL(String(options?.assetsBaseUrl)).origin).toBe(window.location.origin)
  })

  it('compiler: forwards a progress callback to the local diagnostic Worker adapter', async () => {
    const compile = vi.fn().mockResolvedValue(firmware)
    mockFactory.mockReturnValue({ compile })
    const onLog = vi.fn()
    await compileFirmware('void setup() {}', onLog)
    expect(mockFactory).toHaveBeenCalledWith(expect.objectContaining({ onLog }))
    expect(compile).toHaveBeenCalledWith({ board: 'arduino:avr:uno', source: 'void setup() {}' })
  })

  it('compiler: rejects missing firmware data rather than downloading a simulated result', () => {
    expect(() => verifyFirmware({ ...firmware, hex: '', bin: new Uint8Array() })).toThrow('Intel HEX')
    expect(() => verifyFirmware({ ...firmware, usedBytes: 0 })).toThrow('Intel HEX')
    expect(() => verifyFirmware(firmware)).not.toThrow()
  })

  it('compiler: rejects oversized output even when Intel HEX exists', () => {
    expect(() => verifyFirmware({ ...firmware, fitsTarget: false, usedBytes: 33000 }))
      .toThrow('trop volumineux')
  })

  it('compiler: downloads a valid Intel HEX firmware with the Uno-specific filename', () => {
    const url = vi.fn().mockReturnValue('blob:firmware-hex')
    const revoke = vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: url, revokeObjectURL: revoke }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadFirmware(firmware)
    expect(url).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledOnce()
    expect(revoke).toHaveBeenCalledWith('blob:firmware-hex')
    expect(document.querySelector('a[download="arduino-uno-firmware.hex"]')).toBeNull()
    vi.unstubAllGlobals()
  })

  it('compiler: offers a contiguous bin image but never bypasses a failed firmware check', () => {
    const url = vi.fn().mockReturnValue('blob:firmware-bin')
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: url, revokeObjectURL: vi.fn() }))
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadFirmware(firmware, 'bin')
    expect(url).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
    expect(() => downloadFirmware({ ...firmware, fitsTarget: false }, 'bin')).toThrow()
    expect(url).toHaveBeenCalledOnce()
    vi.unstubAllGlobals()
  })
})
