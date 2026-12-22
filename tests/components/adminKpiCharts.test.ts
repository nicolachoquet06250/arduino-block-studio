import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountAdmin } from './adminFixture'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })
const read=(p:string)=>readFileSync(p,'utf8')
describe('correction etape 3 admin kpi graphiques', () => {
  it('COMP-ADMIN2-01 graphiques barres donut donnees reelles', async () => {
    const { wrapper } = await mountAdmin()
    expect(wrapper.text()).toContain('Abonnés par plan')
    const bars = wrapper.findAll('[class*="track"] i')
    expect(bars).toHaveLength(2)
    expect(parseFloat((bars[0]!.element as HTMLElement).style.height)).toBeCloseTo(100 / 3)
    expect((bars[1]!.element as HTMLElement).style.height).toBe('100%')
    expect(wrapper.get('[class*="donut"] strong').text()).toBe('12')
    wrapper.unmount()
  })
  it('COMP-ADMIN2-02 export csv fonctionnel', async () => {
    const { wrapper } = await mountAdmin()
    const createObjectURL = vi.fn(() => 'blob:test')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', class extends URL {
      static createObjectURL = createObjectURL
      static revokeObjectURL = revokeObjectURL
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('kpi-admin.csv')
    })
    await wrapper.findAll('button').find(button => button.text() === 'Exporter CSV')!.trigger('click')
    expect(click).toHaveBeenCalledOnce()
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test')
    wrapper.unmount()
  })
  it('COMP-ADMIN2-03 recherche header admin sans ia', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toContain('adminSearch'); expect(s).toContain('Rechercher un utilisateur') })
  it('COMP-ADMIN2-04 titre droite sidebar admin', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toMatch(/\.pageAdmin \.main h1[^{]*\{ margin-left: 240px;/) })
})
