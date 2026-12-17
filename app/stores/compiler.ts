import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { CompileOutput } from 'cpp-compiler'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { DEMO_EDITOR_MESSAGE } from '#shared/saas/editorRights'
import { useToast } from '~/composables/useToast'
import { generateArduinoCode } from '~/services/arduinoCode'
import { compileFirmware, downloadFirmware, verifyFirmware } from '~/services/firmwareCompiler'
import { embedModelInSource, embeddedModelSizeBytes } from '~/services/hexImport'
import type { FirmwareFormat } from '~/services/firmwareCompiler'
import { formatCompilationFailure, isRetryableCompilationNetworkError } from '~/services/compilerDiagnostics'

export type CompilationStatus = 'idle' | 'running' | 'success' | 'error'

export const useCompilerStore = defineStore('compiler', () => {
  const workspace = useWorkspaceStore()
  const projects = useProjectsStore()
  const { showToast } = useToast()
  const open = ref(false)
  const status = ref<CompilationStatus>('idle')
  const logs = ref<string[]>([])
  const retryableNetworkError = ref(false)
  const result = shallowRef<CompileOutput | null>(null)
  const compiledSource = ref<string | null>(null)
  /** Embarquement du modèle de blocs (SPEC-67) : opt-in, jamais persistant. */
  const embedModel = ref(false)
  const compiledWithModel = ref(false)
  const compiledModelJson = ref<string | null>(null)
  function buildSource(withModel: boolean, modelJson: string | null): string {
    const base = generateArduinoCode(workspace.blocks, false, projects.selectedLibraries)
    if (!withModel || !modelJson) return base
    return embedModelInSource(base, modelJson)
  }
  const firmwareCurrent = computed(() => status.value === 'success' && result.value !== null &&
    compiledSource.value === buildSource(compiledWithModel.value, compiledModelJson.value))

  function write(message: string) { logs.value.push(message) }
  function close() { open.value = false; embedModel.value = false }
  function download(format: FirmwareFormat = 'hex') {
    if (!useEditorAccessStore().rights.compile) return false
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
    // Déconnecté = démo : compilation désactivée, garde au niveau du
    // store (aucun contournement par l'UI). Connecté, tous les plans
    // compilent (SPEC-73).
    if (!useEditorAccessStore().rights.compile) { showToast(DEMO_EDITOR_MESSAGE, 'error'); return }
    if (status.value === 'running') return
    open.value = true
    status.value = 'running'
    retryableNetworkError.value = false
    result.value = null
    compiledSource.value = null
    compiledWithModel.value = false
    compiledModelJson.value = null
    logs.value = []
    const withModel = embedModel.value
    const modelJson = withModel ? projects.exportCurrent() : null
    const source = buildSource(withModel, modelJson)
    compiledWithModel.value = withModel
    compiledModelJson.value = modelJson
    if (withModel && modelJson) {
      write(`Modèle de blocs embarqué dans la section .abs_model (${embeddedModelSizeBytes(modelJson)} octets).`)
    }
    const wiringErrors = projects.wiringErrors
    wiringErrors.forEach(issue => write('[Câblage] ' + issue.title + ' : ' + issue.message))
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
      showToast('Firmware Arduino Uno compilé. Téléchargement manuel disponible.', 'success')
    } catch (error) {
      status.value = 'error'
      retryableNetworkError.value = isRetryableCompilationNetworkError(error)
      for (const line of formatCompilationFailure(error, source)) write(line)
      if (withModel && error instanceof Error && error.message.includes('trop volumineux')) {
        write('Modèle de blocs trop volumineux pour être embarqué : le firmware dépasse le budget flash avec le modèle inclus.')
      }
      showToast('Compilation Arduino échouée. Consulte les logs.', 'error')
    }
  }

  async function retry(): Promise<void> {
    if (status.value !== 'error' || !retryableNetworkError.value) return
    await compile()
  }

  return { open, status, logs, result, compiledSource, firmwareCurrent,
    retryableNetworkError, embedModel, close, compile, retry, download }
})
