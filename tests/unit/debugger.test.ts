import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDebuggerStore } from '@/stores/debugger'

beforeEach(() => setActivePinia(createPinia()))
describe('SPEC-61: state de débogage', () => {
  it('active et retire les points d’arrêt sans doublons', () => {
    const d=useDebuggerStore()
    d.toggleBreakpoint('bloc-1')
    expect(d.breakpointIds).toEqual(['bloc-1'])
    d.toggleBreakpoint('bloc-1')
    expect(d.breakpointIds).toEqual([])
  })
  it('s’arrête avant un bloc marqué puis permet le franchissement', () => {
    const d=useDebuggerStore()
    d.toggleBreakpoint('b2'); d.begin()
    d.paused=false
    expect(d.hit('b2','LED')).toBe(true)
    expect(d.paused).toBe(true)
    d.track('b2','LED')
    expect(d.currentBlockId).toBe('b2')
    expect(d.events.some(e=>e.text.includes('Point d’arrêt'))).toBe(true)
  })
  it('maintient un journal borné et réinitialise les drapeaux à la fin', () => {
    const d=useDebuggerStore()
    d.begin()
    for(let i=0;i<180;i++)d.trace('étape '+i)
    expect(d.events).toHaveLength(150)
    d.finish()
    expect(d.enabled).toBe(false)
    expect(d.paused).toBe(false)
  })
})
