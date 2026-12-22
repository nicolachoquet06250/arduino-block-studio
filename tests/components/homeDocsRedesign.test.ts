import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const read=(p:string)=>readFileSync(p,'utf8')
describe('redesign lot 5 home documentation', () => {
  it('COMP-HOME-01 hero rotations proportions paddings symetriques', () => { const s=read('app/pages/index.vue'); expect(s).toContain('rotate(3deg)'); expect(s).toContain('rotate(-2.2deg)'); expect(s.match(/width: 64%/g)?.length).toBeGreaterThanOrEqual(2); expect(s).not.toContain('width: 61%'); expect(s).toContain('padding: clamp(30px, 5vw, 76px) 0;'); expect(s).toContain('padding-block: 26px;') })
  it('COMP-HOME-02 prix recommande icones formats import attenuees exclues', () => { const s=read('app/components/landing/PricingSection.vue'); expect(s).toContain('Recommandé'); expect(s).not.toContain('Le plus choisi'); expect(s).toContain('fmtIcons'); expect(s).toContain('fmtHex'); expect(s).toContain('.off .fmtIcons{opacity:.45}') })
  it('COMP-HOME-03 documentation onglets sources catalogue sidebar plafonnee', () => { const s=read('app/pages/docs/[[...slug]].vue'); expect(s).toContain('Documentation'); expect(s).toContain('Blocs'); expect(s).toContain('Sources du catalogue'); expect(s).toContain('overflow-y:auto') })
  it('COMP-HOME-04 header toggle connexion footer complet', () => { const h=read('app/components/landing/LandingHeader.vue'); const f=read('app/components/AppFooter.vue'); expect(h).toContain('LandingThemeToggle'); expect(h).toContain('/connexion'); expect(f).toContain('nicovers06.fr'); expect(f).toContain('Mentions légales') })
})
