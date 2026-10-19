import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import WorkspaceBlock from '@/components/WorkspaceBlock.vue'
import { useWorkspaceStore } from '@/stores/workspace'

beforeEach(() => setActivePinia(createPinia()))

describe('SPEC-03: suppression tactile', () => {
  it('supprime un seul bloc via la croix sans déclencher le glisser-déposer', async () => {
    const workspace = useWorkspaceStore()
    const first = workspace.addBlock('delay', { ms: 100 })!
    const second = workspace.addBlock('delay', { ms: 200 })!
    const card = mount(WorkspaceBlock, { props: { block: workspace.findBlock(first)! } })
    const code = card.find('button[aria-label^="Voir le C++"]')
    const remove = card.find('button[aria-label^="Supprimer"]')
    expect(code.exists()).toBe(true)
    expect(remove.exists()).toBe(true)
    expect(code.element.nextElementSibling).toBe(remove.element)
    expect(remove.attributes('draggable')).toBe('false')
    await remove.trigger('pointerdown', { pointerType: 'touch', pointerId: 1 })
    await remove.trigger('click')
    expect(workspace.findBlock(first)).toBeUndefined()
    expect(workspace.findBlock(second)).toBeDefined()
    card.unmount()
  })
})
