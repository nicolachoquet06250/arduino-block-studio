import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const read=(p:string)=>readFileSync(p,'utf8')
describe('correction etape 2 home centree', () => {
  it('COMP-HOMEC-01 hero centre une colonne sans blob', () => {
    const page = read('app/pages/index.vue')
    expect(page).toMatch(/\.hero\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)[^}]*justify-items: center/)
    expect(page).not.toContain('.hero::before')
    expect(page).toMatch(/\.hero\s*\{[^}]*background: var\(--hero-surface\)/)
  })
  it('COMP-HOMEC-02 capture centree rotations conservees', () => {
    const page = read('app/pages/index.vue')
    expect(page).toMatch(/\.heroVisual\s*\{[^}]*width: min\(100%, 1080px\)/)
    expect(page).toContain('rotate(3deg)')
    expect(page).toContain('rotate(-2.2deg)')
  })
  it('COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles', () => {
    const pricing = read('app/components/landing/PricingSection.vue')
    expect(pricing).toMatch(/\.title\s*\{[^}]*text-align:\s*center/)
    expect(pricing).toMatch(/button\[aria-pressed="true"\]\s*\{[^}]*background:\s*light-dark\(var\(--abs-slate\), #0b1220\)/)
    expect(pricing).toContain('$style.tag')
    expect(pricing).not.toMatch(/\.tag\s*\{[^}]*display:\s*none/)
  })
  it('COMP-HOMEC-04 faq liste conteneur unique', () => {
    const pricing = read('app/components/landing/PricingSection.vue')
    expect(pricing).toMatch(/\$style\.details[\s\S]*<table[\s\S]*<\/table>[\s\S]*\$style\.faqTitle[\s\S]*<details v-for=/)
    expect(pricing).not.toMatch(/\.faq details\s*\{[^}]*border-radius/)
  })
})
