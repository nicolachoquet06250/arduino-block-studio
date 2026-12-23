import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import type { UnoSerialPort } from '~/services/unoSerial'

export interface SerialEntry {
  id: number
  time: number
  direction: 'in' | 'out' | 'system'
  text: string
}
export const SERIAL_BAUD_RATES = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400] as const
export type SerialLineEnding = '' | '\n' | '\r' | '\r\n'
const MAX_ENTRIES = 500
const MAX_PENDING = 8192

/** Decode fragmented USB chunks and preserve every complete line, including empty ones. */
export class SerialLineDecoder {
  private decoder = new TextDecoder()
  private pending = ''
  push(bytes: Uint8Array): string[] {
    this.pending += this.decoder.decode(bytes, { stream: true })
    const segments = this.pending.split(/\r\n|\n|\r/g)
    this.pending = segments.pop() ?? ''
    if (this.pending.length > MAX_PENDING) {
      segments.push(this.pending.slice(0, MAX_PENDING) + ' [ligne tronquée]')
      this.pending = ''
    }
    return segments
  }
  finish(): string[] {
    const tail = this.pending + this.decoder.decode()
    this.pending = ''
    return tail ? [tail] : []
  }
}

export const useSerialMonitorStore = defineStore('serialMonitor', () => {
  const usb = useUsbUploaderStore()
  const status = ref<'idle' | 'connecting' | 'connected' | 'error'>('idle')
  const baudRate = ref(9600)
  const lineEnding = ref<SerialLineEnding>('\n')
  const input = ref('')
  const entries = ref<SerialEntry[]>([])
  const error = ref('')
  const connected = computed(() => status.value === 'connected')
  const supported = computed(() => usb.supported)
  let port: UnoSerialPort | null = null
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null
  let task: Promise<void> | null = null
  let session = 0
  let nextId = 1

  function append(direction: SerialEntry['direction'], text: string): void {
    entries.value.push({ id: nextId++, time: Date.now(), direction, text: text.slice(0, MAX_PENDING) })
    if (entries.value.length > MAX_ENTRIES) entries.value.splice(0, entries.value.length - MAX_ENTRIES)
  }
  function clear() { entries.value = [] }
  async function connect(): Promise<boolean> {
    if (!useEditorAccessStore().rights.upload) return false
    if (port || task || status.value === 'connecting' || usb.monitorActive || usb.uploading ||
      !usb.selected || !usb.supported || !SERIAL_BAUD_RATES.includes(baudRate.value as typeof SERIAL_BAUD_RATES[number])) {
      error.value = 'Sélectionne un port USB libre et un débit valide avant de te connecter.'
      return false
    }
    const chosen = usb.selected
    status.value = 'connecting'
    error.value = ''
    usb.setMonitorActive(true)
    const token = ++session
    try {
      await chosen.open({ baudRate: baudRate.value })
      if (!chosen.readable || !chosen.writable) throw new Error('Flux de lecture ou écriture indisponible.')
      port = chosen
      reader = chosen.readable.getReader()
      writer = chosen.writable.getWriter()
      status.value = 'connected'
      append('system', 'Port ouvert à ' + baudRate.value + ' bauds.')
      const decoder = new SerialLineDecoder()
      const activeReader = reader
      task = (async () => {
        try {
          while (session === token && status.value === 'connected') {
            const result = await activeReader.read()
            if (result.done) {
              if (status.value === 'connected') throw new Error('Le périphérique série a été déconnecté.')
              break
            }
            if (result.value) for (const line of decoder.push(result.value)) append('in', line)
          }
          for (const line of decoder.finish()) append('in', line)
        } catch (cause) {
          if (session === token && status.value === 'connected') {
            error.value = cause instanceof Error ? cause.message : String(cause)
            status.value = 'error'
            append('system', error.value)
          }
        } finally {
          try { activeReader.releaseLock() } catch { /* Disconnected */ }
          try { writer?.releaseLock() } catch { /* Disconnected */ }
          reader = null
          writer = null
          port = null
          try { await chosen.close() } catch { /* Already closed */ }
          usb.setMonitorActive(false)
          if (status.value === 'connected') status.value = 'idle'
          task = null
        }
      })()
      return true
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : String(cause)
      status.value = 'error'
      append('system', error.value)
      try { reader?.releaseLock() } catch { /* No active reader */ }
      try { writer?.releaseLock() } catch { /* No active writer */ }
      reader = null
      writer = null
      port = null
      try { await chosen.close() } catch { /* Opening may have failed */ }
      usb.setMonitorActive(false)
      return false
    }
  }
  async function disconnect(): Promise<void> {
    if (!task && status.value !== 'connecting') return
    session++
    status.value = 'idle'
    try { await reader?.cancel() } catch { /* Disconnected */ }
    await task
    append('system', 'Port série fermé.')
  }
  async function send(text: string = input.value): Promise<boolean> {
    if (!connected.value || !writer) return false
    try {
      await writer.write(new TextEncoder().encode(text + lineEnding.value))
      append('out', text)
      input.value = ''
      return true
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : String(cause)
      await disconnect()
      status.value = 'error'
      return false
    }
  }
  return { supported, status, connected, baudRate, lineEnding, input, entries, error,
    connect, disconnect, send, clear, append }
})
