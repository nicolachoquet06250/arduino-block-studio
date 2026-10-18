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
})
