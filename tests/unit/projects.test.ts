import { useEditorAccessStore } from '~/stores/editorAccess'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '~/stores/workspace'
import { useProjectsStore } from '~/stores/projects'
import {
  PROJECTS_STORAGE_KEY, parseProjectFile, readProjectCollection, serializeProject,
} from '~/services/projects'

beforeEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
  setActivePinia(createPinia())
  useEditorAccessStore().setConnected('decouverte', false)
})

describe('SPEC-56: gestion des projets', () => {
  it('initialise Blink sans écraser les projets existants et restaure la dernière sélection', () => {
    const workspace = useWorkspaceStore()
    const projects = useProjectsStore()
    expect(projects.initialize()).toBe(true)
    expect(workspace.blockCount).toBe(7)
    const original = projects.activeProjectId
    expect(projects.createProject('Station météo')).toBe(true)
    expect(workspace.blockCount).toBe(0)
    const id = workspace.addBlock('setup')!
    expect(workspace.findBlock(id)).toBeTruthy()
    expect(readProjectCollection()?.projects).toHaveLength(2)
    expect(original).not.toBe(projects.activeProjectId)
    setActivePinia(createPinia())
    useEditorAccessStore().setConnected('decouverte', false)
    const restored = useProjectsStore()
    expect(restored.initialize()).toBe(true)
    expect(restored.activeProject?.name).toBe('Station météo')
    expect(useWorkspaceStore().blockCount).toBe(1)
    expect(restored.projects).toHaveLength(2)
  })

  it('isole les blueprints de deux projets et sauvegarde les champs modifiés', () => {
    const workspace = useWorkspaceStore()
    const projects = useProjectsStore()
    projects.initialize()
    const first = projects.activeProjectId!
    expect(projects.createProject('Second')).toBe(true)
    const second = projects.activeProjectId!
    const block = workspace.addBlock('delay', { ms: 1500 })!
    expect(workspace.updateField(block, 'ms', 800)).toBe(true)
    expect(projects.selectProject(first)).toBe(true)
    expect(workspace.blockCount).toBe(7)
    expect(projects.selectProject(second)).toBe(true)
    expect(workspace.findBlock(block)?.fields.ms).toBe(800)
  })

  it('préserve les fonctions et références typées à travers une exportation et importation', () => {
    const workspace = useWorkspaceStore()
    const projects = useProjectsStore()
    projects.initialize()
    const fnId = workspace.createFunction()
    workspace.addBlock('param', { name: 'temperature', dataType: 'float' }, fnId)
    const dump = projects.exportCurrent()!
    expect(parseProjectFile(dump).activeFunctionId).toBe(fnId)
    expect(projects.importProject(dump)).toBe(true)
    expect(projects.projects).toHaveLength(2)
    expect(projects.activeProjectId).not.toBe(projects.projects[0]?.id)
    expect(workspace.functions).toHaveLength(1)
    expect(workspace.activeFunctionId).toBe(fnId)
  })

  it('rejette les fichiers mal formés sans altérer le programme courant', () => {
    const workspace = useWorkspaceStore()
    const projects = useProjectsStore()
    projects.initialize()
    const original = JSON.stringify(workspace.blocks)
    expect(projects.importProject('{')).toBe(false)
    expect(projects.error).toContain('JSON')
    const template = JSON.parse(projects.exportCurrent()!)
    template.project.blocks[0].children[0].parentId = 'unknown-parent'
    expect(projects.importProject(JSON.stringify(template))).toBe(false)
    expect(JSON.stringify(workspace.blocks)).toBe(original)
    expect(projects.projects).toHaveLength(1)
  })

  it('renomme, supprime et protège la dernière entrée', () => {
    const projects = useProjectsStore()
    projects.initialize()
    const first = projects.activeProjectId!
    expect(projects.deleteProject(first)).toBe(false)
    expect(projects.renameProject(first, 'Projet renommé')).toBe(true)
    expect(projects.activeProject?.name).toBe('Projet renommé')
    projects.createProject('Deuxième')
    expect(projects.deleteProject(first)).toBe(true)
    expect(projects.projects).toHaveLength(1)
  })

  it('conserve un stockage corrompu sans écrasement automatique', () => {
    localStorage.setItem(PROJECTS_STORAGE_KEY, 'malformed')
    const projects = useProjectsStore()
    expect(projects.initialize()).toBe(false)
    expect(projects.error).toContain('Chargement')
    expect(localStorage.getItem(PROJECTS_STORAGE_KEY)).toBe('malformed')
  })

  it('roundtrip du document versionné', () => {
    const projects = useProjectsStore()
    projects.initialize()
    const project = projects.activeProject!
    const document = serializeProject(project)
    expect(parseProjectFile(document)).toEqual(JSON.parse(JSON.stringify(project)))
    const tampered = JSON.parse(document)
    tampered.version = 100
    expect(() => parseProjectFile(JSON.stringify(tampered))).toThrow('version')
  })
})
