import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { SerialLineDecoder, useSerialMonitorStore } from '~/stores/serialMonitor'
import { useUsbUploaderStore } from '~/stores/usbUploader'
import { useCompilerStore } from '~/stores/compiler'
import { generateArduinoCode } from '~/services/arduinoCode'
import { useWorkspaceStore } from '~/stores/workspace'
import { useEditorAccessStore } from '~/stores/editorAccess'

beforeEach(() => { setActivePinia(createPinia()); useEditorAccessStore().setConnected('decouverte', false, 'Test') })

describe('SPEC-58: Web Serial', () => {
  it('decode les lignes UTF-8 reçues par fragments', () => {
    const decoder = new SerialLineDecoder()
    const encoder = new TextEncoder()
    expect(decoder.push(encoder.encode('temp:2'))).toEqual([])
    expect(decoder.push(encoder.encode('4.5\nhum:60\npart'))).toEqual(['temp:24.5', 'hum:60'])
    expect(decoder.finish()).toEqual(['part'])
  })
  it('empêche le téléversement pendant la réservation du port série', () => {
    const usb = useUsbUploaderStore()
    const compiler = useCompilerStore()
    const workspace = useWorkspaceStore()
    usb.supported = true
    usb.selected = { getInfo: () => ({}), open: vi.fn(), close: vi.fn(),
      setSignals: vi.fn(), readable: null, writable: null }
    compiler.status = 'success'
    compiler.result = {board:'arduino:avr:uno',hex:'',bin:new Uint8Array(),baseAddress:0,
      usedBytes:0,flashLimitBytes:32256,fitsTarget:true,durationMs:1}
    compiler.compiledSource = generateArduinoCode(workspace.blocks)
    expect(usb.canUpload).toBe(true)
    usb.setMonitorActive(true)
    expect(usb.canUpload).toBe(false)
    usb.setMonitorActive(false)
    expect(usb.canUpload).toBe(true)
  })
  it('refuse de se connecter sans port autorisé et borne le journal', async () => {
    const monitor = useSerialMonitorStore()
    expect(await monitor.connect()).toBe(false)
    expect(monitor.error).toContain('port USB')
    for (let i = 0; i < 540; i++) monitor.append('in', 'value:' + i)
    expect(monitor.entries).toHaveLength(500)
    expect(monitor.entries[0]?.text).toBe('value:40')
  })
})
