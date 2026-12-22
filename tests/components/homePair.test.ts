import { describe,it,expect } from 'vitest'; import { readFileSync,existsSync } from 'node:fs';
const s=readFileSync('app/pages/index.vue','utf8'); const pricing=readFileSync('app/components/landing/PricingSection.vue','utf8');
describe('reconstruction page 1 home paire', () => {
 it('COMP-HOME2-01 mention sans compte', () => { expect(s).not.toContain('Sans compte') })
  it('COMP-HOME2-02 titre taille frame', () => {
    expect(s).toMatch(/\.heroCopy h1\s*\{[^}]*font-size: clamp\(2\.125rem, 5vw, 3\.5rem\)/)
    expect(s).toMatch(/\.heroCopy h1\s*\{[^}]*font-weight: 800/)
  })
 it('COMP-HOME2-03 paire desktop committee', () => { expect(existsSync('docs/redesign-paires/home-desktop-light.png')).toBe(true) })
 it('COMP-HOME2-04 paire mobile committee', () => { expect(existsSync('docs/redesign-paires/home-mobile-light.png')).toBe(true) })
  it('COMP-HOME2-05 comparatif detaille trois plans', () => { expect(pricing).toContain('Comparatif détaillé'); expect(pricing).toContain('comparisonRows') })
  it('COMP-HOME2-06 badge le plus choisi frame', () => { expect(pricing).toContain('Le plus choisi') })
  it('COMP-HOME2-07 sous titre une ligne desktop', () => {
    expect(s).toMatch(/\.heroCopy > p\s*\{[^}]*font-size: 1\.1875rem/)
    expect(s).not.toMatch(/\.heroCopy > p\s*\{[^}]*white-space:\s*nowrap/)
  })
  it('COMP-HOME2-08 comparatif mobile colonnes egales', () => {
    expect(pricing).toMatch(/\.comparison tr\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/)
    expect(pricing).toMatch(/\.comparison th:first-child\s*\{\s*grid-column:\s*1 \/ -1/)
  })
})
