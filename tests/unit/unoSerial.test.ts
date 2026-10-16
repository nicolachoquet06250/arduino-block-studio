import { describe, expect, it } from 'vitest'
import type { CompileOutput } from 'cpp-compiler'
import { parseIntelHex } from 'cpp-compiler'
import {
  flashPages, uploadUnoFirmware, unoPortLabel, type UnoSerialPort,
  type UploadProgress,
} from '@/services/unoSerial'

function record(address: number, data: number[], type = 0): string {
  const parts = [data.length, address >> 8, address & 255, type, ...data]
  const checksum = (-parts.reduce((a, b) => a + b, 0)) & 255
  return ':' + [...parts, checksum].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}
function firmware(bytes: number[] = [0x0c, 0x94, 0x00, 0x00]): CompileOutput {
  const hex = record(0, bytes) + '\n' + record(0, [], 1) + '\n'
  const image = parseIntelHex(hex)
  return {
    board: 'arduino:avr:uno', hex, bin: image.bytes,
    baseAddress: image.baseAddress, usedBytes: image.usedBytes,
    flashLimitBytes: 32256, fitsTarget: true, durationMs: 12,
    stderr: [],
  }
}

class FakeOptiboot implements UnoSerialPort {
  readable: ReadableStream<Uint8Array> | null = null
  writable: WritableStream<Uint8Array> | null = null
  private rx: ReadableStreamDefaultController<Uint8Array> | null = null
  readonly flash = new Uint8Array(32256).fill(0xff)
  readonly commands: number[][] = []
  readonly signals: boolean[] = []
  opened = false
  closed = false
  wordAddress = 0
  pagesWritten = 0
  failSignature = false
  failSync = false
  corruptVerification = false
  failRead = false

  getInfo() { return { usbVendorId: 0x2341, usbProductId: 0x0043 } }
  async open(options: { baudRate: number }) {
    if (options.baudRate !== 115200) throw new Error('Wrong baud')
    this.opened = true
    this.readable = new ReadableStream({
      start: controller => { this.rx = controller },
    })
    this.writable = new WritableStream({
      write: chunk => this.respond(chunk),
    })
  }
  async close() { this.closed = true; this.opened = false }
  async setSignals(options: { dataTerminalReady?: boolean }) {
    this.signals.push(!!options.dataTerminalReady)
  }
  respond(chunk: Uint8Array) {
    const data = [...chunk]
    this.commands.push(data)
    const command = data[0]
    const reply = (payload: number[] = []) =>
      this.rx!.enqueue(Uint8Array.from([0x14, ...payload, 0x10]))
    if (this.failRead && command === 0x74) {
      this.rx!.error(new Error('USB disconnected'))
      return
    }
    if (command === 0x30) {
      this.rx!.enqueue(Uint8Array.from(this.failSync ? [0x15] : [0x14, 0x10]))
    } else if (command === 0x75) {
      reply(this.failSignature ? [0x1e, 0x94, 0x06] : [0x1e, 0x95, 0x0f])
    } else if (command === 0x55) {
      this.wordAddress = (data[1]! | (data[2]! << 8)) * 2
      reply()
    } else if (command === 0x64) {
      const length = (data[1]! << 8) | data[2]!
      this.flash.set(data.slice(4, 4 + length), this.wordAddress)
      this.pagesWritten++
      reply()
    } else if (command === 0x74) {
      const length = (data[1]! << 8) | data[2]!
      const bytes = [...this.flash.slice(this.wordAddress, this.wordAddress + length)]
      if (this.corruptVerification) bytes[0] = bytes[0]! ^ 0xff
      reply(bytes)
    } else if (command === 0x50 || command === 0x51) {
      reply()
    } else {
      throw new Error('Unexpected command: 0x' + command?.toString(16))
    }
  }
}

describe('Arduino Uno Web Serial/STK500v1 flash protocol', () => {
  it('USB-U01: valid firmware is divided into 128-byte pages padded with FF and never exceeds app flash', () => {
    const pages = flashPages(firmware([1, 2, 3, 4]))
    expect(pages).toHaveLength(1)
    expect(pages[0]?.address).toBe(0)
    expect([...pages[0]!.bytes.slice(0, 6)]).toEqual([1, 2, 3, 4, 255, 255])
    expect(pages[0]?.bytes).toHaveLength(128)
  })

  it('USB-U02: malformed, inconsistent and non-Uno binaries are rejected before opening USB', async () => {
    const port = new FakeOptiboot()
    const valid = firmware()
    await expect(uploadUnoFirmware(port, { ...valid, hex: valid.hex.replace(/FF/, '00') })).rejects.toThrow('HEX invalide')
    await expect(uploadUnoFirmware(port, { ...valid, board: 'arduino:avr:mega' as 'arduino:avr:uno' })).rejects.toThrow('Uno')
    await expect(uploadUnoFirmware(port, { ...valid, bin: new Uint8Array([1]) })).rejects.toThrow('incohérent')
    expect(port.opened).toBe(false)
    expect(port.commands).toHaveLength(0)
  })

  it('USB-U03: Uno Optiboot sync, ATmega328P signature, write and read-back verification all succeed', async () => {
    const port = new FakeOptiboot()
    const progress: UploadProgress[] = []
    const result = await uploadUnoFirmware(port, firmware([3, 4, 5, 6]), step => progress.push(step))
    expect(result.pagesWritten).toBe(1)
    expect(result.pagesVerified).toBe(1)
    expect(port.signals).toEqual([false, true])
    expect(port.commands.map(command => command[0])).toEqual([
      0x30, 0x75, 0x50, 0x55, 0x64, 0x55, 0x74, 0x51,
    ])
    expect([...port.flash.slice(0, 6)]).toEqual([3, 4, 5, 6, 255, 255])
    expect(progress.map(step => step.phase)).toContain('verify')
    expect(progress.at(-1)?.phase).toBe('complete')
    expect(port.closed).toBe(true)
  })

  it('USB-U04: wrong chip signature aborts BEFORE any flash write and closes the port', async () => {
    const port = new FakeOptiboot()
    port.failSignature = true
    await expect(uploadUnoFirmware(port, firmware())).rejects.toThrow('Signature AVR')
    expect(port.pagesWritten).toBe(0)
    expect(port.closed).toBe(true)
  })

  it('USB-U05: read-back mismatch is reported with its flash address and never marked successful', async () => {
    const port = new FakeOptiboot()
    port.corruptVerification = true
    await expect(uploadUnoFirmware(port, firmware())).rejects.toThrow(/Vérification flash échouée à l’adresse 0x0000/)
    expect(port.pagesWritten).toBe(1)
    expect(port.closed).toBe(true)
  })

  it('USB-U06: bootloader synchronization failure reports STK500v1 and closes USB port', async () => {
    const port = new FakeOptiboot()
    port.failSync = true
    await expect(uploadUnoFirmware(port, firmware())).rejects.toThrow('Impossible de synchroniser Optiboot')
    expect(port.pagesWritten).toBe(0)
    expect(port.closed).toBe(true)
  })

  it('USB-U07: serial disconnect during verification causes a diagnostic failure', async () => {
    const port = new FakeOptiboot()
    port.failRead = true
    await expect(uploadUnoFirmware(port, firmware())).rejects.toThrow('USB disconnected')
    expect(port.closed).toBe(true)
  })

  it('USB-U08: recognized board identifiers and generic serial adapters are described without false certainty', () => {
    const port = new FakeOptiboot()
    expect(unoPortLabel(port)).toBe('Arduino Uno R3 (USB)')
    const clone = { ...port, getInfo: () => ({ usbVendorId: 0x1a86, usbProductId: 0x7523 }) } as unknown as UnoSerialPort
    expect(unoPortLabel(clone)).toContain('clone possible')
    const unknown = { ...port, getInfo: () => ({ usbVendorId: 0x1234, usbProductId: 0xabcd }) } as unknown as UnoSerialPort
    expect(unoPortLabel(unknown)).toContain('1234:abcd')
  })
})
