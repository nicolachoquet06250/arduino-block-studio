import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useWorkspaceStore } from '@/stores/workspace'
import { useHistoryStore } from '@/stores/history'
import { useCodeNavigationStore } from '@/stores/codeNavigation'
import type { Block } from '@/types/blocks'
import { isArduinoLibraryId, type ArduinoLibraryId } from '@/services/arduinoLibraries'
import {
  canCreateProject, createProjectId, parseProjectFile, readProjectCollection,
  serializeProject, writeProjectCollection, type ProjectCollection, type StudioProject,
} from '@/services/projects'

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
    initialize, createProject, selectProject, renameProject, deleteProject,
    importProject, exportCurrent, saveCurrent, close,
  }
})
