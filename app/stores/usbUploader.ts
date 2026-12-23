import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useProjectsStore } from '~/stores/projects'
import { useCompilerStore } from '~/stores/compiler'
import { useEditorAccessStore } from '~/stores/editorAccess'
import { DEMO_EDITOR_MESSAGE } from '#shared/saas/editorRights'
import { useToast } from '~/composables/useToast'
import {
  getWebSerial, unoPortLabel, uploadUnoFirmware, type UnoSerialPort, type UploadProgress,
} from '~/services/unoSerial'

export type UsbUploadStatus = 'idle' | 'uploading' | 'success' | 'error'

export const useUsbUploaderStore = defineStore('usbUploader', () => {
  const compiler = useCompilerStore()
  const projects = useProjectsStore()
  const { showToast } = useToast()
  const supported = ref(getWebSerial() !== null)
  const selected = shallowRef<UnoSerialPort | null>(null)
  const ports = shallowRef<UnoSerialPort[]>([])
  const uploading = ref(false)
  const monitorActive = ref(false)
  function setMonitorActive(value: boolean) { monitorActive.value = value }
  const status = ref<UsbUploadStatus>('idle')
  const progress = ref(0)
  const phase = ref<string>('')
  const logs = ref<string[]>([])
  const connectionError = ref('')
  const portLabel = computed(() => selected.value ? unoPortLabel(selected.value) : '')
  const canUpload = computed(() => useEditorAccessStore().rights.upload && supported.value && selected.value !== null &&
    compiler.firmwareCurrent && projects.wiringErrors.length === 0 && !uploading.value && !monitorActive.value && compiler.status !== 'running')
  let listening = false

  function log(message: string) { logs.value.push(message) }
  async function refresh() {
    const serial = getWebSerial()
    supported.value = !!serial
    if (!serial) {
      selected.value = null
      ports.value = []
      return
    }
    try {
      const granted = await serial.getPorts()
      ports.value = granted
      if (selected.value && !granted.includes(selected.value)) {
        selected.value = null
        connectionError.value = 'La connexion USB a été débranchée ou son autorisation retirée.'
      }
      if (!selected.value) {
        selected.value = granted.find(port => {
          const { usbVendorId, usbProductId } = port.getInfo()
          return (usbVendorId === 0x2341 || usbVendorId === 0x2a03) &&
            (usbProductId === 0x0043 || usbProductId === 0x0001)
        }) ?? null
      }
    } catch (error) {
      connectionError.value = `Détection des ports impossible : ${error instanceof Error ? error.message : String(error)}`
    }
  }

  function handleConnect() { void refresh() }
  function handleDisconnect() {
    if (!uploading.value && selected.value) {
      connectionError.value = 'La connexion USB a été débranchée ou son autorisation retirée.'
      selected.value = null
    }
    void refresh()
  }

  async function startWatching() {
    if (!useEditorAccessStore().rights.upload) return
    const serial = getWebSerial()
    supported.value = !!serial
    if (!serial) return
    if (!listening) {
      serial.addEventListener('connect', handleConnect)
      serial.addEventListener('disconnect', handleDisconnect)
      listening = true
    }
    await refresh()
  }
  function stopWatching() {
    const serial = getWebSerial()
    if (serial && listening) {
      serial.removeEventListener('connect', handleConnect)
      serial.removeEventListener('disconnect', handleDisconnect)
    }
    listening = false
  }

  /** This must be called synchronously from a click, before any await. */
  async function choosePort() {
    if (!useEditorAccessStore().rights.upload) return false
    const serial = getWebSerial()
    if (monitorActive.value) {
      connectionError.value = 'Ferme le moniteur série avant de changer de port.'
      return false
    }
    if (!serial) {
      connectionError.value = 'Web Serial indisponible : utilise Chrome ou Edge sur ordinateur, en HTTPS ou localhost.'
      supported.value = false
      return false
    }
    try {
      const permission = serial.requestPort()
      const port = await permission
      selected.value = port
      connectionError.value = ''
      status.value = 'idle'
      await refresh()
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotFoundError') return false
      connectionError.value = `Autorisation du port série impossible : ${error instanceof Error ? error.message : String(error)}`
      return false
    }
  }

  function handleProgress(update: UploadProgress) {
    phase.value = update.phase
    const fraction = update.total ? update.current / update.total : 0
    progress.value = update.phase === 'verify' ? Math.round(50 + fraction * 50)
      : update.phase === 'write' ? Math.round(fraction * 50)
      : update.phase === 'complete' ? 100 : 0
    // Avoid generating several hundred Vue log entries for long sketches.
    if (!['write', 'verify'].includes(update.phase) ||
      update.current === 1 || update.current === update.total || update.current % 8 === 0) {
      log(update.message)
    }
  }

  async function upload(): Promise<boolean> {
    // Déconnecté = démo : téléversement désactivé, garde au niveau du store.
    if (!useEditorAccessStore().rights.upload) { showToast(DEMO_EDITOR_MESSAGE, 'error'); return false }
    if (projects.wiringErrors.length) {
      status.value = 'error'
      logs.value = projects.wiringErrors.map(issue => issue.title + ' : ' + issue.message)
      showToast('Câblage incompatible avec le programme. Corrige les erreurs avant le téléversement.', 'error')
      return false
    }
    if (!canUpload.value || !compiler.result || !selected.value) return false
    const port = selected.value
    const firmware = compiler.result
    uploading.value = true
    status.value = 'uploading'
    progress.value = 0
    phase.value = 'opening'
    logs.value = [`Carte sélectionnée : ${unoPortLabel(port)}`,
      'Téléversement demandé explicitement. Le programme actuellement installé sera remplacé.']
    try {
      const result = await uploadUnoFirmware(port, firmware, handleProgress)
      status.value = 'success'
      progress.value = 100
      log(`Installation terminée : ${result.pagesWritten} pages écrites et ${result.pagesVerified} pages vérifiées en ${Math.round(result.durationMs)} ms.`)
      showToast('Programme installé et vérifié sur Arduino Uno.', 'success')
      return true
    } catch (error) {
      status.value = 'error'
      log(`Erreur USB : ${error instanceof Error ? error.message : String(error)}`)
      showToast('Téléversement Arduino échoué. Consulte les logs USB.', 'error')
      return false
    } finally {
      uploading.value = false
      await refresh()
    }
  }

  return {
    supported, selected, ports, portLabel, uploading, monitorActive, setMonitorActive, status, progress, phase, logs,
    connectionError, canUpload, refresh, startWatching, stopWatching, choosePort, upload,
  }
})
