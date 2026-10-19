import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import WorkspaceBlock from '@/components/WorkspaceBlock.vue'
import DebuggerPanel from '@/components/DebuggerPanel.vue'
import { useDebuggerStore } from '@/stores/debugger'
import { useWorkspaceStore } from '@/stores/workspace'

beforeEach(() => setActivePinia(createPinia()))
describe('SPEC-61: interface débogage', () => {
  it('affiche le point d’arrêt sur un bloc et le retrouve dans le panneau', async () => {
    const w=useWorkspaceStore()
    const id=w.addBlock('delay',{ms:20})!
    const block=w.findBlock(id)!
    const card=mount(WorkspaceBlock,{props:{block}})
    const panel=mount(DebuggerPanel)
    await card.find('button[aria-label="Ajouter point d’arrêt"]').trigger('click')
    expect(card.find('button[aria-label="Retirer point d’arrêt"]').exists()).toBe(true)
    expect(panel.text()).toContain('Points d’arrêt')
    expect(panel.text()).toContain(id)
    card.unmount();panel.unmount()
  })
  it('ne propose aucun breakpoint sur les blocs de structure', () => {
    const w = useWorkspaceStore()
    const id = w.addBlock('if')!
    const card = mount(WorkspaceBlock, { props: { block: w.findBlock(id)! } })
    expect(card.find('button[aria-label*="point d’arrêt"]').exists()).toBe(false)
    card.unmount()
  })

  it('commande le démarrage et l’avancement avec le contrôleur simulé', async () => {
    const panel=mount(DebuggerPanel)
    const d=useDebuggerStore()
    const events:string[]=[]
    d.connect({startDebug:()=>{events.push('start');d.begin()},pause:()=>events.push('pause'),resume:()=>events.push('resume'),
      step:()=>events.push('step'),stop:()=>events.push('stop')})
    await panel.find('#debug-start').trigger('click')
    await panel.find('#debug-step').trigger('click')
    expect(events).toEqual(['start','step'])
    panel.unmount()
    d.connect(null)
  })
  it('bascule un breakpoint deux fois avec les événements tactiles sans propager le drag', async () => {
    const workspace = useWorkspaceStore()
    const blockId = workspace.addBlock('delay', { ms: 20 })!
    const card = mount(WorkspaceBlock, { props: { block: workspace.findBlock(blockId)! } })
    const debuggerStore = useDebuggerStore()
    let pointerBubbles = 0
    let touchBubbles = 0
    card.element.addEventListener('pointerdown', () => pointerBubbles++)
    card.element.addEventListener('touchstart', () => touchBubbles++)

    const add = card.find('button[aria-label="Ajouter point d’arrêt"]')
    await add.trigger('pointerdown', { pointerType: 'touch', isPrimary: true, button: 0 })
    await add.trigger('touchstart')
    await add.trigger('pointerup', { pointerType: 'touch', isPrimary: true, button: 0 })
    await add.trigger('click')
    expect(pointerBubbles).toBe(0)
    expect(touchBubbles).toBe(0)
    expect(debuggerStore.breakpointIds).toEqual([blockId])
    expect(card.find('button[aria-label="Retirer point d’arrêt"]').attributes('aria-pressed')).toBe('true')

    const remove = card.find('button[aria-label="Retirer point d’arrêt"]')
    await remove.trigger('pointerdown', { pointerType: 'touch', isPrimary: true, button: 0 })
    await remove.trigger('touchstart')
    await remove.trigger('pointerup', { pointerType: 'touch', isPrimary: true, button: 0 })
    await remove.trigger('click')
    expect(pointerBubbles).toBe(0)
    expect(touchBubbles).toBe(0)
    expect(debuggerStore.breakpointIds).toEqual([])
    expect(card.find('button[aria-label="Ajouter point d’arrêt"]').attributes('aria-pressed')).toBe('false')
    card.unmount()
  })

})
