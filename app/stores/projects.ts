import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { validateProjectWiring } from '~/services/wiringValidation'
import { CLOUD_SYNC_LABELS, decodeCloudProject, type CloudSyncState } from '#shared/saas/cloudProject'
import { CloudApiError, cloudSession, createCloudProject, deleteCloudProject, dismissImport, getClassProjectForTeacher, getCloudProject,
  importCloudProjects, importDismissed, listCloudProjects, readCloudMap, saveCloudProject, toCloudContent,
  writeCloudMap, type ClassSessionParticipation, type CloudProjectRow } from '~/services/cloudProjects'
import { normalizeArduinoLibraries } from '~/services/arduinoLibraries'
import { normalizeWiring } from '~/services/wiringEditor'
import { useWorkspaceStore } from '~/stores/workspace'
import { useEditorAccessStore } from '~/stores/editorAccess'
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
  const access = useEditorAccessStore()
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
    // Les opérations de câblage et les changements de projet restent en mémoire en démo.
    if (access.demo) return true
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
      const saved = access.demo ? null : readProjectCollection()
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
    const ok = persist()
    if (ok) scheduleCloudSave(id)
    return ok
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
    const ok = persist()
    if (ok && cloudMap.value[id]) void removeCloudCopy(id)
    return ok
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
    if (access.demo || !activeProject.value) return null
    saveCurrent()
    return serializeProject(activeProject.value)
  }
  function close(): void { open.value = false }

  watch(() => [workspace.blocks, workspace.activeFunctionId], () => {
    if (initialized.value && !restoring) { saveCurrent(); scheduleCloudSave() }
  }, { deep: true, flush: 'sync' })

  // ---- Éditeur cloud (SPEC-79) : local-first, synchro compte connecté ----
  // Déconnecté : mode démo systématique (projets éphémères, compilation et
  // téléversement désactivés, demande Nicolas 2026-12-17). Connecté : projets cloud
  // listés/ouverts ici, autosauvegarde débouncée du projet actif mappé,
  // copie locale toujours écrite d'abord (hors-ligne sans perte).
  const cloudState = ref<CloudSyncState>('demo')
  const cloudUser = ref<{ id: number, themePreference?: string, displayName: string } | null>(null)
  const cloudPlanName = ref('')
  const cloudMax = ref<number | null>(null)
  const cloudProjects = ref<CloudProjectRow[]>([])
  const classSession = ref<ClassSessionParticipation | null>(null)
  const classConsultation = ref<{ projectId: number, authorDisplayName: string, className: string } | null>(null)
  const cloudMap = ref<Record<string, number>>({})
  const cloudError = ref('')
  const importProposal = ref(false)
  const activeCloudId = computed(() => activeProjectId.value ? cloudMap.value[activeProjectId.value] ?? null : null)
  // Le chargement de la liste cloud ne garantit pas que le projet actif y figure.
  const activeSyncState = computed<CloudSyncState>(() =>
    cloudState.value === 'enregistre' && !activeCloudId.value ? 'local' : cloudState.value)
  const cloudLabel = computed(() => CLOUD_SYNC_LABELS[activeSyncState.value])
  const unmappedLocalProjects = computed(() => projects.value.filter(p => !cloudMap.value[p.id]))
  let pendingSave: string | undefined
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let knownLocalIds = new Set<string>()
  let cloudReady = false
  let generation = 0
  let stopWatchingProjects: (() => void) | undefined
  function onOnline() { if (cloudState.value === 'hors-ligne') void retryCloudSync() }

  // Pinia survit aux navigations Nuxt. Un essai ne doit jamais devenir le
  // projet initial du compte, ni reprendre la collection de la session précédente.
  function leaveEditor() {
    // Terminer la sauvegarde différée du compte avant de vider sa collection.
    if (pendingSave && !access.demo) void flushCloudSave(pendingSave)
    pendingSave = undefined
    generation++
    stopWatchingProjects?.()
    window.removeEventListener('online', onOnline)
    if (saveTimer) clearTimeout(saveTimer)
    initialized.value = false
    cloudReady = false
    collection.value = null
    cloudUser.value = null
    cloudProjects.value = []
    cloudPlanName.value = ''
    cloudMax.value = null
    cloudMap.value = {}
    classSession.value = null
    classConsultation.value = null
    importProposal.value = false
    cloudState.value = 'demo'
    cloudError.value = error.value = ''
    open.value = false
    access.setDemo()
    access.resolved = false
    workspace.clearWorkspace()
    history.reset()
    codeNav.clear()
  }

  function persistCloudMap() { if (!access.demo && cloudUser.value) writeCloudMap(cloudUser.value.id, cloudMap.value) }
  function setCloudFailure(cause: unknown) {
    if (cause instanceof CloudApiError && (cause.code === 'OFFLINE' || (typeof navigator !== 'undefined' && !navigator.onLine))) {
      cloudState.value = 'hors-ligne'
      cloudError.value = 'Hors ligne : vos modifications restent dans ce navigateur et partiront à la reconnexion.'
    } else {
      cloudState.value = 'erreur'
      cloudError.value = cause instanceof Error ? cause.message : 'Synchronisation cloud impossible.'
    }
  }
  async function refreshCloud(): Promise<void> {
    if (access.demo) return
    const current = generation
    const data = await listCloudProjects()
    if (current !== generation) return
    cloudProjects.value = data.projects
    classSession.value = data.classSession ?? null
    cloudMax.value = data.maxCloudProjects
    cloudPlanName.value = data.plan?.name ?? cloudPlanName.value
    // Reconstruit la correspondance depuis le localId embarqué (autre navigateur).
    for (const row of data.projects) {
      const localId = decodeCloudProject(row.blocks, row.name).localId
      if (localId && projects.value.some(p => p.id === localId)) cloudMap.value[localId] = row.id
    }
    persistCloudMap()
  }
  async function initCloud(): Promise<void> {
    if (cloudReady || cloudState.value === 'chargement') return
    cloudState.value = 'chargement'
    const current = generation
    try {
      const session = await cloudSession()
      if (current !== generation) return
      // Seule une session vérifiée peut restaurer la bibliothèque locale.
      if (access.demo) {
        initialized.value = false
        collection.value = null
        workspace.clearWorkspace()
      }
      cloudUser.value = { id: session.user.id, themePreference: session.user.themePreference, displayName: session.user.displayName }
      access.setConnected(session.plan?.code ?? null, !!session.isOwner, session.user.displayName, session.editor ?? null)
      if (access.demo) throw new Error('Droits indisponibles')
      initialize()
      history.reset()
      cloudPlanName.value = session.plan?.name ?? ''
      cloudMap.value = readCloudMap(session.user.id)
      await refreshCloud()
      if (current !== generation) return
      cloudReady = true
      knownLocalIds = new Set(projects.value.map(p => p.id))
      cloudState.value = 'enregistre'
      cloudError.value = ''
      // Première connexion : proposer l'import des projets locaux non
      // mappés, sans rien déplacer ni supprimer (refus mémorisé par compte).
      importProposal.value = unmappedLocalProjects.value.length > 0 && !importDismissed(session.user.id)
      if (typeof window !== 'undefined')
        window.addEventListener('online', onOnline)
      // Nouveau projet local créé connecté -> copie cloud immédiate.
      stopWatchingProjects = watch(() => projects.value.map(p => p.id), (ids) => {
        for (const id of ids) if (!knownLocalIds.has(id)) { knownLocalIds.add(id); void pushLocalToCloud(id) }
      })
    } catch (cause) {
      if (current !== generation) return
      cloudReady = false
      if (access.connected && !access.demo && !(cause instanceof CloudApiError && cause.status === 401)) {
        setCloudFailure(cause)
        return
      }
      if (cloudUser.value) leaveEditor()
      cloudState.value = 'demo'
      access.setDemo()
      initialize()
    }
  }
  async function pushLocalToCloud(localId: string): Promise<boolean> {
    const current = generation
    const project = projects.value.find(p => p.id === localId)
    if (!cloudUser.value || !project || cloudMap.value[localId]) return false
    saveCurrent()
    cloudState.value = 'en-cours'
    try {
      const { project: created } = await createCloudProject(project.name, toCloudContent(project))
      if (current !== generation) return false
      cloudMap.value[localId] = created.id
      persistCloudMap()
      await refreshCloud()
      if (current !== generation) return false
      cloudState.value = 'enregistre'; cloudError.value = ''
      return true
    } catch (cause) { if (current === generation) setCloudFailure(cause); return false }
  }
  function scheduleCloudSave(localId = activeProjectId.value ?? undefined): void {
    if (!cloudUser.value || !localId || !cloudMap.value[localId]) return
    if (saveTimer) clearTimeout(saveTimer)
    cloudState.value = 'en-cours'
    pendingSave = localId
    saveTimer = setTimeout(() => {
      pendingSave = undefined
      void flushCloudSave(localId)
    }, 1200)
  }
  async function flushCloudSave(localId: string): Promise<boolean> {
    const current = generation
    const project = projects.value.find(p => p.id === localId)
    const cloudId = cloudMap.value[localId]
    if (access.demo || !project || !cloudId) return false
    if (localId === activeProjectId.value) saveCurrent()
    try {
      await saveCloudProject(cloudId, project.name, toCloudContent(project))
      if (current !== generation) return false
      cloudState.value = 'enregistre'; cloudError.value = ''
      const row = cloudProjects.value.find(p => p.id === cloudId)
      if (row) { row.name = project.name; row.updatedAt = new Date().toISOString() }
      return true
    } catch (cause) { if (current === generation) setCloudFailure(cause); return false }
  }
  async function retryCloudSync(): Promise<void> {
    const current = generation
    if (!cloudUser.value) return initCloud()
    cloudState.value = 'en-cours'
    try {
      await refreshCloud()
      if (current !== generation) return
      if (activeProjectId.value && cloudMap.value[activeProjectId.value])
        await flushCloudSave(activeProjectId.value)
      if (cloudState.value === 'en-cours') { cloudState.value = 'enregistre'; cloudError.value = '' }
    } catch (cause) { if (current === generation) setCloudFailure(cause) }
  }
  async function openCloudProject(cloudId: number): Promise<boolean> {
    if (access.demo || !collection.value) return false
    const current = generation
    cloudState.value = 'en-cours'
    try {
      const { project: row, content } = await getCloudProject(cloudId)
      if (current !== generation) return false
      const now = Date.now()
      const existingLocalId = Object.entries(cloudMap.value).find(([, id]) => id === cloudId)?.[0]
      const candidate: StudioProject = {
        id: existingLocalId ?? createProjectId(),
        name: (row.name || content.name).slice(0, 80),
        createdAt: row.createdAt ? Date.parse(row.createdAt) || now : now,
        updatedAt: now,
        blocks: content.blocks as Block[],
        activeFunctionId: content.activeFunctionId,
        ...(content.libraries ? { libraries: normalizeArduinoLibraries(content.libraries) } : {}),
        ...(content.wiring ? { wiring: normalizeWiring(content.wiring) } : {}),
      }
      // Validation complète du format projet avant de toucher à l'éditeur.
      const validated = (JSON.parse(serializeProject(candidate)) as { project: StudioProject }).project
      saveCurrent()
      const index = collection.value.projects.findIndex(p => p.id === validated.id)
      if (index >= 0) collection.value.projects[index] = validated
      else {
        if (!canCreateProject(collection.value)) { cloudError.value = 'Nombre maximal de projets locaux atteint (50).'; cloudState.value = 'erreur'; return false }
        collection.value.projects.push(validated)
        knownLocalIds.add(validated.id)
      }
      cloudMap.value[validated.id] = cloudId
      persistCloudMap()
      collection.value.activeProjectId = validated.id
      restore(validated)
      persist()
      cloudState.value = 'enregistre'; cloudError.value = ''
      return true
    } catch (cause) { if (current === generation) setCloudFailure(cause); return false }
  }
  // Consultation enseignant (SPEC-81) : copie locale non mappée au
  // cloud de l'élève ; aucune autosauvegarde ne repart vers son projet.
  async function openClassProjectCopy(cloudId: number): Promise<boolean> {
    if (access.demo || !collection.value) return false
    const current = generation
    cloudState.value = 'en-cours'
    try {
      const { project: row, content } = await getClassProjectForTeacher(cloudId)
      if (current !== generation) return false
      const now = Date.now()
      const candidate: StudioProject = {
        id: createProjectId(),
        name: `${row.name || content.name} (consultation)`.slice(0, 80),
        createdAt: now, updatedAt: now,
        blocks: content.blocks as Block[],
        activeFunctionId: content.activeFunctionId,
        ...(content.libraries ? { libraries: normalizeArduinoLibraries(content.libraries) } : {}),
        ...(content.wiring ? { wiring: normalizeWiring(content.wiring) } : {}),
      }
      const validated = (JSON.parse(serializeProject(candidate)) as { project: StudioProject }).project
      saveCurrent()
      if (!canCreateProject(collection.value)) { cloudError.value = 'Nombre maximal de projets locaux atteint (50).'; cloudState.value = 'erreur'; return false }
      knownLocalIds.add(validated.id)
      collection.value.projects.push(validated)
      collection.value.activeProjectId = validated.id
      classConsultation.value = { projectId: cloudId, authorDisplayName: row.authorDisplayName, className: row.className }
      restore(validated)
      persist()
      cloudState.value = 'enregistre'; cloudError.value = ''
      return true
    } catch (cause) { if (current === generation) setCloudFailure(cause); return false }
  }
  async function importLocalProjects(): Promise<{ imported: number, skipped: number } | null> {
    const current = generation
    if (!cloudUser.value) return null
    saveCurrent()
    cloudState.value = 'en-cours'
    try {
      const items = unmappedLocalProjects.value.map(p => ({ name: p.name, content: toCloudContent(p) }))
      const result = await importCloudProjects(items)
      if (current !== generation) return null
      for (const row of result.imported) {
        const localId = decodeCloudProject(row.blocks, row.name).localId
        if (localId) cloudMap.value[localId] = row.id
      }
      persistCloudMap()
      await refreshCloud()
      if (current !== generation) return null
      importProposal.value = false
      cloudState.value = 'enregistre'
      cloudError.value = result.skippedCount
        ? `${result.skippedCount} projet(s) non importé(s) : limite du plan ${cloudPlanName.value} atteinte. Ils restent dans ce navigateur.`
        : ''
      return { imported: result.imported.length, skipped: result.skippedCount }
    } catch (cause) { if (current === generation) setCloudFailure(cause); return null }
  }
  function dismissImportProposal(): void {
    importProposal.value = false
    if (cloudUser.value) dismissImport(cloudUser.value.id)
  }
  async function removeCloudCopy(localId: string): Promise<void> {
    const current = generation
    const cloudId = cloudMap.value[localId]
    if (!cloudId) return
    try {
      await deleteCloudProject(cloudId)
      if (current !== generation) return
      delete cloudMap.value[localId]
      persistCloudMap()
      cloudProjects.value = cloudProjects.value.filter(p => p.id !== cloudId)
    } catch (cause) { if (current === generation) setCloudFailure(cause) }
  }

  return {
    open, initialized, error, projects, activeProjectId, activeProject,
    selectedLibraries, toggleLibrary,
    wiringDevices, wiringDiagnostics, wiringErrors, loadExampleWiring, addWiringDevice, removeWiringDevice, renameWiringDevice, moveWiringDevice, setWiringPin, syncWiringFromBlocks,
    initialize, createProject, selectProject, renameProject, deleteProject,
    importProject, createProjectFromIno, createProjectFromHex, exportCurrent, saveCurrent, close,
    cloudState: activeSyncState, cloudUser, cloudPlanName, cloudMax, cloudProjects, cloudMap, cloudError, cloudLabel, classSession, classConsultation,
    activeCloudId, importProposal, unmappedLocalProjects,
    initCloud, leaveEditor, refreshCloud, openCloudProject, openClassProjectCopy, importLocalProjects, dismissImportProposal,
    pushLocalToCloud, retryCloudSync,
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
