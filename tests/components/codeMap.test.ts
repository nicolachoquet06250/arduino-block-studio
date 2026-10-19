import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import CodePanel from '@/components/CodePanel.vue'
import WorkspaceBlock from '@/components/WorkspaceBlock.vue'
import { useCodeNavigationStore } from '@/stores/codeNavigation'
import { useWorkspaceStore } from '@/stores/workspace'
import { useUiStore } from '@/stores/ui'

beforeEach(() => setActivePinia(createPinia()))
describe('SPEC-62: sélection code-bloc', () => {
  it('permet de cliquer sur une ligne C++ pour sélectionner le bloc source', async () => {
    const w=useWorkspaceStore()
    const id=w.addBlock('delay',{ms:800})!
    const panel=mount(CodePanel)
    const line=panel.findAll('[data-code-line]').find(x=>x.text().includes('delay(800);'))
    expect(line).toBeTruthy()
    await line!.trigger('click')
    expect(useCodeNavigationStore().selectedBlockId).toBe(id)
    panel.unmount()
  })
  it('sélectionne le code C++ depuis le bouton d’un bloc, sans casser le bloc draggable', async () => {
    const w=useWorkspaceStore()
    const id=w.addBlock('delay',{ms:600})!
    const card=mount(WorkspaceBlock,{props:{block:w.findBlock(id)!}})
    const ui=useUiStore()
    await card.find('button[aria-label^="Voir le C++"]').trigger('click')
    expect(ui.rightTab).toBe('code')
    expect(useCodeNavigationStore().selectedBlockId).toBe(id)
    expect(card.attributes('draggable')).toBe('true')
    card.unmount()
  })
  it('ouvre le tiroir C++ pour une instruction sur mobile et tablette', async () => {
    const w = useWorkspaceStore()
    const id = w.addBlock('delay', { ms: 700 })!
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({ matches: query === '(max-width: 1024px)', media: query })) as typeof window.matchMedia
    try {
      const card = mount(WorkspaceBlock, { props: { block: w.findBlock(id)! } })
      const ui = useUiStore()
      expect(ui.rightDrawerOpen).toBe(false)
      await card.find('button[aria-label^="Voir le C++"]').trigger('pointerup', { pointerType: 'touch', isPrimary: true, button: 0 })
      await card.find('button[aria-label^="Voir le C++"]').trigger('click')
      expect(ui.rightDrawerOpen).toBe(true)
      expect(ui.rightTab).toBe('code')
      expect(useCodeNavigationStore().selectedBlockId).toBe(id)
      card.unmount()
    } finally { window.matchMedia = original }
  })

  it('surligne seulement les lignes de début et fin des structures C++', async () => {
    const w = useWorkspaceStore()
    const id = w.addBlock('if', { left: 1, operator: '==', right: 1 })!
    const panel = mount(CodePanel)
    const card = mount(WorkspaceBlock, { props: { block: w.findBlock(id)! } })
    await card.find('button[aria-label^="Voir le C++"]').trigger('click')
    const lines = panel.findAll('[data-code-line]')
    const highlighted = lines.filter(line => line.classes().some(name => name.includes('highlightedLine')))
    expect(highlighted).toHaveLength(2)
    expect(highlighted[0]!.text()).toContain('if')
    expect(highlighted[1]!.text()).toContain('}')
    card.unmount()
    panel.unmount()
  })

})
