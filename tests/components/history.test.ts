import './nuxtAutoImport'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '~/pages/editor.vue'
import WorkspaceCanvas from '~/components/WorkspaceCanvas.vue'
import { useWorkspaceStore } from '~/stores/workspace'
import { useHistoryStore } from '~/stores/history'

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('SPEC-57: commandes de l’historique', () => {
  it('expose les boutons et le panneau dans les onglets existants', async () => {
    const workspace = useWorkspaceStore()
    const history = useHistoryStore()
    history.reset()
    const panel = mount(WorkspaceCanvas)
    expect(panel.find('button[aria-label="Annuler la modification"]').attributes('disabled')).toBeDefined()
    workspace.addBlock('setup')
    await nextTick()
    await nextTick() // capture is batched into a microtask before the Vue render
    expect(panel.find('button[aria-label="Annuler la modification"]').attributes('disabled')).toBeUndefined()
    await panel.find('button[aria-label="Afficher l\'historique"]').trigger('click')
    expect(panel.find('aside[aria-label="Historique des modifications"]').exists()).toBe(true)
    await panel.find('button[aria-label="Annuler la modification"]').trigger('click')
    expect(workspace.blocks).toHaveLength(0)
    expect(history.canRedo).toBe(true)
    panel.unmount()
  })

  it('intercepte Ctrl+Z et Ctrl+Y hors des entrées de texte', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const wrapper = mount(App, { global: { plugins: [pinia] } })
    await nextTick()
    const workspace = useWorkspaceStore(pinia)
    const history = useHistoryStore(pinia)
    const original = workspace.blockCount
    workspace.addBlock('delay')
    await nextTick()
    expect(history.canUndo).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }))
    await nextTick()
    expect(workspace.blockCount).toBe(original)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true, bubbles: true }))
    await nextTick()
    expect(workspace.blockCount).toBe(original + 1)
    wrapper.unmount()
  })
})
