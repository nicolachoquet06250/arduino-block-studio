import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const read=(p:string)=>readFileSync(p,'utf8')
describe('redesign lot 5 home documentation', () => {
  it('COMP-HOME-01 hero rotations proportions paddings symetriques', () => {
    const page = read('app/pages/index.vue')
    expect(page).toMatch(/\.heroVisual\s*\{[^}]*position: relative/)
    expect(page).toMatch(/\.hardware\s*\{[^}]*width: 57%/)
    expect(page).toContain('rotate(3deg)')
    expect(page).toContain('rotate(-2.2deg)')
    expect(page).toMatch(/\.hero\s*\{[^}]*padding: [^;]* 24px /)
  })
  it('COMP-HOME-02 prix recommande icones formats import attenuees exclues', () => {
    const pricing = read('app/components/landing/PricingSection.vue')
    expect(pricing).toContain('Le plus choisi')
    expect(pricing).toContain('aria-label=".ino et .hex"')
    expect(pricing).toContain('<use href="#tarifs-formats"')
    expect(pricing).toMatch(/\.off \.fmtIcons\s*\{\s*opacity:\s*\.45/)
  })
  it('COMP-HOME-03 documentation onglets sources catalogue sidebar plafonnee', () => { const s=read('app/pages/docs/[[...slug]].vue'); expect(s).toContain('Documentation'); expect(s).toContain('Blocs'); expect(s).toContain('Sources du catalogue'); expect(s).toContain('overflow-y:auto') })
  it('COMP-HOME-04 header toggle connexion footer complet', () => { const h=read('app/components/landing/LandingHeader.vue'); const f=read('app/components/AppFooter.vue'); expect(h).toContain('LandingThemeToggle'); expect(h).toContain('/connexion'); expect(f).toContain('nicovers06.fr'); expect(f).toContain('Mentions légales') })
})
