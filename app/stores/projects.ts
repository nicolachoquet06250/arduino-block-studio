import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { validateProjectWiring } from '~/services/wiringValidation'
import { useWorkspaceStore } from '~/stores/workspace'
import { useHistoryStore } from '~/stores/history'
import { useCodeNavigationStore } from '~/stores/codeNavigation'
import type { Block } from '#shared/types/blocks'
import { isArduinoLibraryId, type ArduinoLibraryId } from '~/services/arduinoLibraries'
import { parseIno, type InoImportResult } from '~/services/inoImport'
import { parseHex, type HexImportResult } from '~/services/hexImport'
import { createAvailableWiringDevice, wiringDevicesFromBlocks, wiringDefinition, wiringPinField, wiringPinValue,
  planWiringImport, connectorPins, isWiringType, type WiringDevice, type WiringType } from '~/services/wiringEditor'
import {
  canCreateProject, createProjectId, parseProjectFile, readProjectCollection,
  serializeProject, writeProjectCollection, type ProjectCollection, type StudioProject,
} from '~/services/projects'

export const useProjectsStore = defineStore('projects', () => {
  const workspace = useWorkspaceStore()
  const history = useHistoryStore()
  const codeNav = useCodeNavigationStore()
  const open = ref(false)
  const initialized = ref(false)
  const error = ref('')
  const collection = ref<ProjectCollection | null>(null)
  const projects = computed(() => collection.value?.projects ?? [])
  const activeProjectId = computed(() => collection.value?.activeProjectId ?? null)
  const activeProject = computed(() => projects.value.find(p => p.id === activeProjectId.value) ?? null)
  const selectedLibraries = computed<ArduinoLibraryId[]>(() => activeProject.value?.libraries ?? [])
  function toggleLibrary(id: ArduinoLibraryId): boolean {
    if (!isArduinoLibraryId(id) || !activeProject.value || !initialized.value) return false
    const current = selectedLibraries.value
    activeProject.value.libraries = current.includes(id) ? current.filter(x => x !== id) : [...current, id]
    activeProject.value.updatedAt = Date.now()
    return persist()
  }
  const wiringDiagnostics = computed(() => validateProjectWiring(workspace.blocks, wiringDevices.value))
  const wiringErrors = computed(() => wiringDiagnostics.value.filter(issue => issue.severity === 'error'))
  const wiringDevices = computed<WiringDevice[]>(() => activeProject.value?.wiring ?? [])
  function addWiringDevice(type: WiringType): string | null {
    if (!activeProject.value || !isWiringType(type) || wiringDevices.value.length >= 40) return null
    const device = createAvailableWiringDevice(type, createProjectId(), wiringDevices.value)
    if (!device) return null
    activeProject.value.wiring = [...wiringDevices.value, device]
    activeProject.value.updatedAt = Date.now()
    persist()
    return device.id
  }
  function removeWiringDevice(id: string): boolean {
    if (!activeProject.value || !wiringDevices.value.some(d => d.id === id)) return false
    activeProject.value.wiring = wiringDevices.value.filter(d => d.id !== id)
    activeProject.value.updatedAt = Date.now()
    return persist()
  }
  function renameWiringDevice(id: string, label: string): boolean {
    const device = wiringDevices.value.find(d => d.id === id)
    if (!device || !label.trim() || label.length > 70) return false
    device.label = label.trim()
    if (activeProject.value) activeProject.value.updatedAt = Date.now()
    return persist()
  }
  function moveWiringDevice(id: string, x: number, y: number): boolean {
    const device = wiringDevices.value.find(d => d.id === id)
    if (!device || !Number.isFinite(x) || !Number.isFinite(y)) return false
    device.x = Math.max(0, Math.min(680, Math.round(x)))
    device.y = Math.max(0, Math.min(400, Math.round(y)))
    if (activeProject.value) activeProject.value.updatedAt = Date.now()
    return persist()
  }
  function setWiringPin(id: string, signal: string, pin: string): boolean {
    const device = wiringDevices.value.find(d => d.id === id)
    const connector = device && wiringDefinition(device.type).connectors.find(c => c.name === signal)
    if (!device || !connector || !connectorPins(connector.kind).includes(pin)) return false
    const linked = device.linkedBlockId ? workspace.findBlock(device.linkedBlockId) : undefined
    const field = wiringPinField(device.type, signal)
    if (linked && field && !workspace.updateField(linked.id, field, wiringPinValue(pin))) return false
    device.pins[signal] = pin
    if (activeProject.value) activeProject.value.updatedAt = Date.now()
    return persist()
  }
  function loadExampleWiring(): number {
    if (!activeProject.value) return 0
    const devices = wiringDevicesFromBlocks(workspace.blocks, [])
    activeProject.value.wiring = devices
    activeProject.value.updatedAt = Date.now()
    persist()
    return devices.length
  }
  function syncWiringFromBlocks() {
    const project = activeProject.value
    if (!project) return { added: 0, errors: [] }
    const { devices, errors } = planWiringImport(workspace.blocks, wiringDevices.value)
    const added: WiringDevice[] = []
    const wasRestoring = restoring
    restoring = true
    try {
      for (const device of devices) {
        const block = device.linkedBlockId ? workspace.findBlock(device.linkedBlockId) : undefined
        const previousFields = block ? { ...block.fields } : undefined
        const updated = !block || Object.entries(device.pins).every(([signal, pin]) => {
          const field = wiringPinField(device.type, signal)
          const value = wiringPinValue(pin)
          return !field || String(block.fields[field]) === String(value)
            || workspace.updateField(block.id, field, value)
        })
        if (updated) added.push(device)
        else if (block && previousFields) {
          block.fields = previousFields
          errors.push(device.label + ' : impossible de mettre à jour les broches du bloc associé.')
        }
      }
      if (added.length) project.wiring = [...wiringDevices.value, ...added]
    } finally {
      restoring = wasRestoring
    }
    if (added.length && !saveCurrent()) errors.push(error.value)
    return { added: added.length, errors }
  }
  let restoring = false

  function persist(): boolean {
    if (!collection.value) return false
    try {
      writeProjectCollection(collection.value)
      error.value = ''
      return true
    } catch (cause) {
      error.value = `Enregistrement local impossible : ${cause instanceof Error ? cause.message : String(cause)}`
      return false
    }
  }
  function saveCurrent(): boolean {
    if (!initialized.value || restoring || !activeProject.value) return false
    const current = activeProject.value
    current.blocks = JSON.parse(JSON.stringify(workspace.blocks)) as Block[]
    current.activeFunctionId = workspace.activeFunctionId
    current.updatedAt = Date.now()
    return persist()
  }
  function restore(project: StudioProject): void {
    restoring = true
    try {
      workspace.blocks = JSON.parse(JSON.stringify(project.blocks)) as Block[]
      workspace.activeFunctionId = project.activeFunctionId
    } finally {
      restoring = false
    }
    history.reset()
    codeNav.clear()
  }
  function initialize(): boolean {
    if (initialized.value) return true
    try {
      const saved = readProjectCollection()
      if (saved) {
        collection.value = saved
        restore(saved.projects.find(p => p.id === saved.activeProjectId)!)
      } else {
        if (!workspace.blocks.length) workspace.loadExample('blink')
        const now = Date.now()
        const initial: StudioProject = {
          id: createProjectId(), name: 'Mon projet', createdAt: now, updatedAt: now,
          blocks: JSON.parse(JSON.stringify(workspace.blocks)) as Block[], activeFunctionId: workspace.activeFunctionId,
          wiring: wiringDevicesFromBlocks(workspace.blocks, []),
        }
        collection.value = { version: 1, activeProjectId: initial.id, projects: [initial] }
        persist()
      }
      initialized.value = true
      return true
    } catch (cause) {
      error.value = `Chargement des projets impossible : ${cause instanceof Error ? cause.message : String(cause)}`
      if (!workspace.blocks.length) workspace.loadExample('blink')
      // Do not overwrite a damaged library on disk without an explicit recovery action.
      initialized.value = true
      return false
    }
  }
  function createProject(name = 'Nouveau projet'): boolean {
    if (!collection.value || !canCreateProject(collection.value)) {
      error.value = 'Nombre maximal de projets atteint (50).'
      return false
    }
    saveCurrent()
    const now = Date.now()
    const project: StudioProject = {
      id: createProjectId(), name: name.trim().slice(0, 80) || 'Nouveau projet',
      createdAt: now, updatedAt: now, blocks: [], activeFunctionId: null,
    }
    collection.value.projects.push(project)
    collection.value.activeProjectId = project.id
    restore(project)
    return persist()
  }
  function selectProject(id: string): boolean {
    if (!collection.value) return false
    const project = collection.value.projects.find(item => item.id === id)
    if (!project) return false
    if (id === activeProjectId.value) return true
    saveCurrent()
    collection.value.activeProjectId = id
    restore(project)
    return persist()
  }
  function renameProject(id: string, name: string): boolean {
    const project = projects.value.find(item => item.id === id)
    if (!project || !name.trim() || name.trim().length > 80) return false
    project.name = name.trim()
    project.updatedAt = Date.now()
    return persist()
  }
  function deleteProject(id: string): boolean {
    if (!collection.value || collection.value.projects.length <= 1 ||
      !collection.value.projects.some(item => item.id === id)) return false
    if (id === activeProjectId.value) {
      const alternate = collection.value.projects.find(item => item.id !== id)!
      collection.value.activeProjectId = alternate.id
      restore(alternate)
    }
    collection.value.projects = collection.value.projects.filter(item => item.id !== id)
    return persist()
  }
  function importProject(raw: string): boolean {
    if (!collection.value || !canCreateProject(collection.value)) {
      error.value = 'Nombre maximal de projets atteint (50).'
      return false
    }
    let parsed: StudioProject
    try { parsed = parseProjectFile(raw) }
    catch (cause) {
      error.value = cause instanceof Error ? cause.message : String(cause)
      return false
    }
    saveCurrent()
    const imported = { ...parsed, id: createProjectId(), name: parsed.name.slice(0, 80) }
    collection.value.projects.push(imported)
    collection.value.activeProjectId = imported.id
    restore(imported)
    return persist()
  }
  /** Import `.ino` (SPEC-66) : crée un projet neuf pré-rempli, jamais une fusion. */
  function createProjectFromIno(source: string, fileName = 'import.ino'): InoImportResult | null {
    if (!collection.value || !canCreateProject(collection.value)) {
      error.value = 'Nombre maximal de projets atteint (50).'
      return null
    }
    const report = parseIno(source)
    if (report.error) {
      error.value = report.error
      return null
    }
    saveCurrent()
    const now = Date.now()
    const baseName = fileName.replace(/\.[^.]*$/, '')
    const project: StudioProject = {
      id: createProjectId(), name: baseName.trim().slice(0, 80) || 'Nouveau projet',
      createdAt: now, updatedAt: now, blocks: report.blocks,
      activeFunctionId: report.blocks.find(block => block.key === 'function_def')?.id ?? null,
      libraries: librariesFromHeaders(report.libraries),
    }
    collection.value.projects.push(project)
    collection.value.activeProjectId = project.id
    restore(project)
    if (!persist()) return null
    return report
  }
  /** Import `.hex` (SPEC-67, phase 1) : crée un projet neuf depuis le modèle embarqué. */
  function createProjectFromHex(source: string, fileName = 'firmware.hex'): HexImportResult | null {
    if (!collection.value || !canCreateProject(collection.value)) {
      error.value = 'Nombre maximal de projets atteint (50).'
      return null
    }
    const result = parseHex(source)
    if (!result.ok || !result.project) {
      error.value = result.error ?? 'Import .hex impossible.'
      return null
    }
    saveCurrent()
    const baseName = fileName.replace(/\.[^.]*$/, '')
    const imported: StudioProject = {
      ...result.project, id: createProjectId(),
      name: (result.project.name || baseName).slice(0, 80) || 'Nouveau projet',
    }
    collection.value.projects.push(imported)
    collection.value.activeProjectId = imported.id
    restore(imported)
    if (!persist()) return null
    return result
  }
  function exportCurrent(): string | null {
    if (!activeProject.value) return null
    saveCurrent()
    return serializeProject(activeProject.value)
  }
  function close(): void { open.value = false }

  watch(() => [workspace.blocks, workspace.activeFunctionId], () => {
    if (initialized.value && !restoring) saveCurrent()
  }, { deep: true, flush: 'sync' })

  return {
    open, initialized, error, projects, activeProjectId, activeProject,
    selectedLibraries, toggleLibrary,
    wiringDevices, wiringDiagnostics, wiringErrors, loadExampleWiring, addWiringDevice, removeWiringDevice, renameWiringDevice, moveWiringDevice, setWiringPin, syncWiringFromBlocks,
    initialize, createProject, selectProject, renameProject, deleteProject,
    importProject, createProjectFromIno, createProjectFromHex, exportCurrent, saveCurrent, close,
  }
})

/** En-têtes `#include` reconnus → bibliothèques du Studio (SPEC-66). */
function librariesFromHeaders(headers: readonly string[]): ArduinoLibraryId[] {
  const mapping: Record<string, ArduinoLibraryId> = {
    'Servo.h': 'servo', 'LedControl.h': 'ledcontrol', 'Wire.h': 'wire', 'math.h': 'math',
  }
  const ids: ArduinoLibraryId[] = []
  for (const header of headers) {
    const id = mapping[header]
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}
