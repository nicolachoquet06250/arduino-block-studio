import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { useWorkspaceStore } from '@/stores/workspace'
import { useHistoryStore } from '@/stores/history'
import { useProjectsStore } from '@/stores/projects'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('SPEC-57: historique du workspace', () => {
  it('annule et rétablit la création et l’édition de blocs', async () => {
    const workspace = useWorkspaceStore()
    const history = useHistoryStore()
    workspace.loadExample('blink')
    history.reset()
    const before = workspace.blockCount
    const id = workspace.addBlock('delay', { ms: 200 })!
    workspace.updateField(id, 'ms', 450)
    await nextTick()
    expect(history.canUndo).toBe(true)
    expect(workspace.blockCount).toBe(before + 1)
    expect(history.undo()).toBe(true)
    expect(workspace.blockCount).toBe(before)
    expect(history.canRedo).toBe(true)
    expect(history.redo()).toBe(true)
    expect(workspace.findBlock(id)?.fields.ms).toBe(450)
  })

  it('regroupe plusieurs mutations synchrones en une seule étape', async () => {
    const workspace = useWorkspaceStore()
    const history = useHistoryStore()
    history.reset()
    workspace.addBlock('setup')
    workspace.addBlock('loop')
    await nextTick()
    expect(history.past).toHaveLength(1)
    history.undo()
    expect(workspace.blocks).toHaveLength(0)
  })

  it('supprime redo après une nouvelle modification', async () => {
    const workspace = useWorkspaceStore()
    const history = useHistoryStore()
    history.reset()
    workspace.addBlock('delay')
    await nextTick()
    history.undo()
    expect(history.canRedo).toBe(true)
    workspace.addBlock('serial_print')
    await nextTick()
    expect(history.canRedo).toBe(false)
    expect(history.canUndo).toBe(true)
  })

  it('restaure directement une étape de la chronologie', async () => {
    const workspace = useWorkspaceStore()
    const history = useHistoryStore()
    history.reset()
    workspace.addBlock('setup')
    await nextTick()
    workspace.addBlock('loop')
    await nextTick()
    expect(history.timeline).toHaveLength(3)
    expect(history.jumpTo(1)).toBe(true)
    expect(workspace.blocks.map(b => b.key)).toEqual(['setup'])
    expect(history.redo()).toBe(true)
    expect(workspace.blocks.map(b => b.key)).toEqual(['setup', 'loop'])
  })

  it('ne crée pas une étape pour la simple sélection d’un onglet', async () => {
    const workspace = useWorkspaceStore()
    const history = useHistoryStore()
    const fn = workspace.createFunction()
    history.reset()
    workspace.selectFunction(null)
    workspace.selectFunction(fn)
    await nextTick()
    expect(history.canUndo).toBe(false)
  })

  it('réinitialise l’historique lors du changement de projet', async () => {
    const workspace = useWorkspaceStore()
    const projects = useProjectsStore()
    const history = useHistoryStore()
    projects.initialize()
    history.reset()
    const first = projects.activeProjectId!
    workspace.addBlock('delay')
    await nextTick()
    expect(history.canUndo).toBe(true)
    expect(projects.createProject('Projet 2')).toBe(true)
    expect(history.canUndo).toBe(false)
    workspace.addBlock('loop')
    await nextTick()
    expect(history.canUndo).toBe(true)
    expect(projects.selectProject(first)).toBe(true)
    expect(history.canUndo).toBe(false)
    expect(workspace.blocks.some(b => b.key === 'delay')).toBe(true)
  })
})
