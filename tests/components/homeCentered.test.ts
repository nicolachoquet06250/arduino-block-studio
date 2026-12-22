import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const read=(p:string)=>readFileSync(p,'utf8')
describe('correction etape 2 home centree', () => {
  it('COMP-HOMEC-01 hero centre une colonne sans blob', () => { const s=read('app/pages/index.vue'); expect(s).toContain('.hero{grid-template-columns:1fr'); expect(s).toContain('.hero::before{display:none}'); expect(s).toContain('white-space:nowrap') })
  it('COMP-HOMEC-02 capture centree rotations conservees', () => { const s=read('app/pages/index.vue'); expect(s).toContain('rotate(3deg)'); expect(s).toContain('rotate(-2.2deg)'); expect(s).toContain('width:min(920px,92vw)') })
  it('COMP-HOMEC-03 prix centres pilule sombre eyebrow masque', () => { const s=read('app/components/landing/PricingSection.vue'); expect(s).toContain('.pricing{text-align:center}'); expect(s).toContain('.toggle{background:var(--abs-night)'); expect(s).toContain('.plan .tag{display:none}') })
  it('COMP-HOMEC-04 faq liste conteneur unique', () => { const s=read('app/components/landing/PricingSection.vue'); expect(s).toContain('.faq{grid-template-columns:1fr'); expect(s).toContain('Le plus choisi') })
})
