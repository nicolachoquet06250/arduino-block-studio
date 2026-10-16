import type { CompileOutput } from 'cpp-compiler'
import { parseIntelHex } from 'cpp-compiler'

/** Web Serial is Chromium-only, HTTPS/localhost and requires user consent. */
export interface SerialPortInfo {
  usbVendorId?: number
  usbProductId?: number
}
export interface UnoSerialPort {
  getInfo(): SerialPortInfo
  open(options: { baudRate: number; bufferSize?: number }): Promise<void>
  close(): Promise<void>
  setSignals(options: { dataTerminalReady?: boolean; requestToSend?: boolean }): Promise<void>
  readonly readable: ReadableStream<Uint8Array> | null
  readonly writable: WritableStream<Uint8Array> | null
}
export interface UnoSerial {
  getPorts(): Promise<UnoSerialPort[]>
  requestPort(options?: { filters?: { usbVendorId: number; usbProductId?: number }[] }): Promise<UnoSerialPort>
  addEventListener(type: 'connect' | 'disconnect', listener: (event: Event) => void): void
  removeEventListener(type: 'connect' | 'disconnect', listener: (event: Event) => void): void
}

const UNO_APP_FLASH_BYTES = 32256
const PAGE_SIZE = 128
const BAUD_RATE = 115200
const STK_INSYNC = 0x14
const STK_OK = 0x10
const EOP = 0x20
const SIGNATURE_ATMEGA328P = [0x1e, 0x95, 0x0f]

export type UploadPhase = 'opening' | 'reset' | 'sync' | 'signature' | 'write' | 'verify' | 'complete'
export interface UploadProgress {
  phase: UploadPhase
  current: number
  total: number
  message: string
}
export interface UploadResult {
  bytesWritten: number
  pagesWritten: number
  pagesVerified: number
  durationMs: number
}
export type UploadNotifier = (progress: UploadProgress) => void
export interface FlashPage { address: number; bytes: Uint8Array }
export class UnoUploadError extends Error {
  constructor(message: string, readonly phase: UploadPhase, options?: ErrorOptions) {
    super(message, options)
    this.name = 'UnoUploadError'
  }
}
export function getWebSerial(): UnoSerial | null {
  if (typeof navigator === 'undefined' || !('serial' in navigator)) return null
  return (navigator as Navigator & { serial?: UnoSerial }).serial ?? null
}
export function unoPortLabel(port: UnoSerialPort): string {
  const { usbVendorId, usbProductId } = port.getInfo()
  if (usbVendorId === 0x2341 || usbVendorId === 0x2a03) {
    if (usbProductId === 0x0043 || usbProductId === 0x0001) return 'Arduino Uno R3 (USB)'
    return 'Carte Arduino (USB)'
  }
  if (usbVendorId === 0x1a86 || usbVendorId === 0x0403 || usbVendorId === 0x10c4) {
    return 'Adaptateur USB-série (Arduino Uno clone possible)'
  }
  if (usbVendorId === undefined) return 'Port série autorisé'
  return `Port USB-série (${usbVendorId.toString(16).padStart(4, '0')}:${(usbProductId ?? 0).toString(16).padStart(4, '0')})`
}

/** Never trust an arbitrary binary: reparse/check Intel HEX before writing hardware. */
export function flashPages(output: CompileOutput): FlashPage[] {
  if (output.board !== 'arduino:avr:uno' || !output.fitsTarget) {
    throw new UnoUploadError('Ce firmware ne correspond pas à une Arduino Uno ou dépasse sa mémoire.', 'opening')
  }
  let image: ReturnType<typeof parseIntelHex>
  try {
    image = parseIntelHex(output.hex, UNO_APP_FLASH_BYTES)
  } catch (error) {
    throw new UnoUploadError(`Firmware HEX invalide : ${error instanceof Error ? error.message : String(error)}`, 'opening')
  }
  if (image.baseAddress !== 0 || image.bytes.length === 0 || image.bytes.length > UNO_APP_FLASH_BYTES) {
    throw new UnoUploadError('Le firmware doit commencer à 0x0000 et rester sous 0x7E00 (zone réservée au bootloader).', 'opening')
  }
  if (output.bin.length !== image.bytes.length || output.baseAddress !== 0 || output.usedBytes !== image.usedBytes ||
    !output.bin.every((byte, index) => byte === image.bytes[index])) {
    throw new UnoUploadError('Firmware incohérent : le HEX et le binaire compilé ne correspondent pas.', 'opening')
  }
  const pages: FlashPage[] = []
  for (let address = 0; address < image.bytes.length; address += PAGE_SIZE) {
    const bytes = new Uint8Array(PAGE_SIZE).fill(0xff)
    bytes.set(image.bytes.slice(address, address + PAGE_SIZE))
    pages.push({ address, bytes })
  }
  return pages
}

function delay(milliseconds: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, milliseconds))
}

/** Single-reader buffered UART session; timeouts do not leave orphaned .read() calls. */
class SerialSession {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null
  private bytes: number[] = []
  private wake: (() => void) | null = null
  private failure: Error | null = null
  private closed = false
  private pumping: Promise<void> | null = null

  constructor(private readonly port: UnoSerialPort) {}

  async open() {
    await this.port.open({ baudRate: BAUD_RATE })
    if (!this.port.readable || !this.port.writable) {
      throw new Error('Le navigateur ne fournit pas les flux série nécessaires.')
    }
    this.reader = this.port.readable.getReader()
    this.writer = this.port.writable.getWriter()
    this.pumping = this.pump()
  }

  private signal() {
    const resolve = this.wake
    this.wake = null
    resolve?.()
  }

  private async pump() {
    try {
      while (!this.closed) {
        const response = await this.reader!.read()
        if (response.done) throw new Error('Le port USB a été déconnecté pendant le téléversement.')
        if (response.value) this.bytes.push(...response.value)
        this.signal()
      }
    } catch (error) {
      if (!this.closed) {
        this.failure = error instanceof Error ? error : new Error(String(error))
        this.signal()
      }
    }
  }

  async send(command: number[]) {
    if (!this.writer) throw new Error('Port série non ouvert.')
    await this.writer.write(new Uint8Array(command))
  }

  flush() { this.bytes.length = 0 }

  async receive(size: number, timeoutMs = 900): Promise<Uint8Array> {
    const deadline = Date.now() + timeoutMs
    while (this.bytes.length < size) {
      if (this.failure) throw this.failure
      const left = deadline - Date.now()
      if (left <= 0) throw new Error(`Délai de réponse STK500 dépassé (${timeoutMs} ms).`)
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          this.wake = null
          reject(new Error(`Délai de réponse STK500 dépassé (${timeoutMs} ms).`))
        }, left)
        this.wake = () => { clearTimeout(timer); resolve() }
      })
    }
    return Uint8Array.from(this.bytes.splice(0, size))
  }

  async command(bytes: number[], expected = 0, timeoutMs = 900): Promise<Uint8Array> {
    await this.send([...bytes, EOP])
    const start = (await this.receive(1, timeoutMs))[0]
    if (start !== STK_INSYNC) {
      throw new Error(`Réponse STK500 incorrecte : INSYNC attendu (0x14), reçu 0x${start?.toString(16).padStart(2, '0') ?? '??'}.`)
    }
    const payload = expected ? await this.receive(expected, timeoutMs) : new Uint8Array()
    const end = (await this.receive(1, timeoutMs))[0]
    if (end !== STK_OK) throw new Error(`Réponse STK500 incorrecte : OK attendu (0x10), reçu 0x${end?.toString(16).padStart(2, '0') ?? '??'}.`)
    return payload
  }

  async close() {
    this.closed = true
    try { await this.reader?.cancel() } catch { /* Port may be disconnected. */ }
    try { await this.pumping } catch { /* Reader may have failed on disconnect. */ }
    try { this.reader?.releaseLock() } catch { /* Ignore a closed stream. */ }
    try { this.writer?.releaseLock() } catch { /* Ignore a closed stream. */ }
    try { await this.port.close() } catch { /* Already disconnected or closed. */ }
  }
}

async function sync(session: SerialSession) {
  let last: unknown
  for (let attempt = 1; attempt <= 8; attempt++) {
    session.flush()
    try {
      await session.command([0x30], 0, 280)
      return
    } catch (error) {
      last = error
      await delay(35)
    }
  }
  throw new Error(`Impossible de synchroniser Optiboot (STK500v1 à 115200 bauds, 8 essais). ${last instanceof Error ? last.message : ''}`)
}

/**
 * Programs ATmega328P application flash through Uno R3 Optiboot.
 * The signature and every flashed page are verified before success is reported.
 */
export async function uploadUnoFirmware(
  port: UnoSerialPort,
  firmware: CompileOutput,
  onProgress?: UploadNotifier,
): Promise<UploadResult> {
  // All safety checks happen before opening the port or writing any command.
  const pages = flashPages(firmware)
  const start = performance.now()
  let phase: UploadPhase = 'opening'
  const notify = (current: number, total: number, message: string) =>
    onProgress?.({ phase, current, total, message })
  const session = new SerialSession(port)
  let programming = false
  try {
    notify(0, pages.length, 'Ouverture du port série à 115200 bauds…')
    await session.open()

    phase = 'reset'
    notify(0, pages.length, 'Réinitialisation de l’Arduino via DTR…')
    await port.setSignals({ dataTerminalReady: false, requestToSend: false })
    await delay(60)
    await port.setSignals({ dataTerminalReady: true })
    await delay(180)

    phase = 'sync'
    notify(0, pages.length, 'Synchronisation avec le bootloader Optiboot…')
    await sync(session)

    phase = 'signature'
    const signature = await session.command([0x75], 3)
    if (signature.some((value, index) => value !== SIGNATURE_ATMEGA328P[index])) {
      throw new Error(`Signature AVR non prise en charge : ${Array.from(signature, b => b.toString(16).padStart(2, '0')).join(' ')} ; attendu 1e 95 0f (ATmega328P).`)
    }
    notify(0, pages.length, 'ATmega328P identifié ; bootloader prêt.')
    await session.command([0x50])
    programming = true

    phase = 'write'
    for (const [index, page] of pages.entries()) {
      const wordAddress = page.address / 2
      await session.command([0x55, wordAddress & 0xff, wordAddress >> 8])
      await session.command([0x64, 0x00, PAGE_SIZE, 0x46, ...page.bytes], 0, 2500)
      notify(index + 1, pages.length, `Écriture flash : ${index + 1}/${pages.length} pages`)
    }

    phase = 'verify'
    for (const [index, page] of pages.entries()) {
      const wordAddress = page.address / 2
      await session.command([0x55, wordAddress & 0xff, wordAddress >> 8])
      const actual = await session.command([0x74, 0x00, PAGE_SIZE, 0x46], PAGE_SIZE, 2500)
      const mismatch = actual.findIndex((byte, offset) => byte !== page.bytes[offset])
      if (mismatch !== -1) {
        const address = page.address + mismatch
        throw new Error(`Vérification flash échouée à l’adresse 0x${address.toString(16).padStart(4, '0')} : écrit 0x${page.bytes[mismatch]!.toString(16).padStart(2, '0')}, lu 0x${actual[mismatch]!.toString(16).padStart(2, '0')}.`)
      }
      notify(index + 1, pages.length, `Vérification flash : ${index + 1}/${pages.length} pages`)
    }

    phase = 'complete'
    notify(pages.length, pages.length, 'Firmware installé et vérifié ; démarrage du programme.')
    // Optiboot may immediately reset, so a late acknowledgement is not fatal
    // after all pages were read back and successfully verified.
    try { await session.command([0x51], 0, 350) } catch { /* Program may already run. */ }
    return {
      bytesWritten: pages.length * PAGE_SIZE,
      pagesWritten: pages.length,
      pagesVerified: pages.length,
      durationMs: performance.now() - start,
    }
  } catch (error) {
    if (programming) {
      try { await session.command([0x51], 0, 250) } catch { /* Link may be lost. */ }
    }
    throw new UnoUploadError(
      `Téléversement Arduino Uno interrompu (${phase}) : ${error instanceof Error ? error.message : String(error)}`,
      phase, { cause: error },
    )
  } finally {
    await session.close()
  }
}
