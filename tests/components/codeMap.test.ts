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
    await card.find('button[aria-label="Voir le C++ de Attendre (Pause)"]').trigger('click')
    expect(ui.rightTab).toBe('code')
    expect(useCodeNavigationStore().selectedBlockId).toBe(id)
    expect(card.attributes('draggable')).toBe('true')
    card.unmount()
  })
})
