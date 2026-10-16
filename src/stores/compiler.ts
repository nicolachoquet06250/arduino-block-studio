import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { CompileOutput } from 'cpp-compiler'
import { useWorkspaceStore } from '@/stores/workspace'
import { useToast } from '@/composables/useToast'
import { generateArduinoCode } from '@/services/arduinoCode'
import { compileFirmware, downloadFirmware, verifyFirmware } from '@/services/firmwareCompiler'
import type { FirmwareFormat } from '@/services/firmwareCompiler'
import { formatCompilationFailure } from '@/services/compilerDiagnostics'

export type CompilationStatus = 'idle' | 'running' | 'success' | 'error'

export const useCompilerStore = defineStore('compiler', () => {
  const workspace = useWorkspaceStore()
  const { showToast } = useToast()
  const open = ref(false)
  const status = ref<CompilationStatus>('idle')
  const logs = ref<string[]>([])
  const result = shallowRef<CompileOutput | null>(null)
  const compiledSource = ref<string | null>(null)
  const firmwareCurrent = computed(() => status.value === 'success' && result.value !== null &&
    compiledSource.value === generateArduinoCode(workspace.blocks))

  function write(message: string) { logs.value.push(message) }
  function close() { open.value = false }
  function download(format: FirmwareFormat = 'hex') {
    if (!result.value || status.value !== 'success') return false
    try {
      downloadFirmware(result.value, format)
      write(`Téléchargement demandé : arduino-uno-firmware.${format}`)
      return true
    } catch (error) {
      write(`Téléchargement impossible : ${error instanceof Error ? error.message : String(error)}`)
      showToast('Téléchargement du firmware impossible.', 'error')
      return false
    }
  }

  async function compile(): Promise<void> {
    if (status.value === 'running') return
    open.value = true
    status.value = 'running'
    result.value = null
    compiledSource.value = null
    logs.value = []
    const source = generateArduinoCode(workspace.blocks)
    write('Cible : Arduino Uno R3 (ATmega328P / 16 MHz)')
    write('Compilateur : avr-gcc WebAssembly (navigateur)')
    write(`Code C++ transmis : ${source.length} caractères`)
    try {
      const firmware = await compileFirmware(source, write)
      verifyFirmware(firmware)
      result.value = firmware
      compiledSource.value = source
      status.value = 'success'
      write('Compilation AVR terminée avec succès.')
      write(`Flash : ${firmware.usedBytes} / ${firmware.flashLimitBytes} octets`)
      write(`Durée : ${Math.round(firmware.durationMs)} ms`)
      // The supplied facade does not expose compiler stdout on successful builds.
      if (download('hex')) showToast('Firmware Arduino Uno compilé et téléchargé.', 'success')
      else showToast('Firmware compilé : téléchargement manuel disponible.', 'info')
    } catch (error) {
      status.value = 'error'
      for (const line of formatCompilationFailure(error, source)) write(line)
      showToast('Compilation Arduino échouée. Consulte les logs.', 'error')
    }
  }

  return { open, status, logs, result, compiledSource, firmwareCurrent, close, compile, download }
})
