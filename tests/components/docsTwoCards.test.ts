import { describe,it,expect } from 'vitest'; import { readFileSync } from 'node:fs';
const s=readFileSync('app/pages/docs/[[...slug]].vue','utf8');
describe('correction etape 5 documentation deux cartes', () => {
 it('COMP-DOC2-01 deux cartes rayon 16', () => {
   expect(s).toMatch(/\.sidebar, \.content \{[^}]*border-radius:var\(--abs-radius\)/)
   expect(s).toContain('grid-template-columns: minmax(310px, 380px) minmax(0, 1fr)')
   expect(s).toContain('grid-template-columns:minmax(0, 1fr)')
   expect(readFileSync('app/assets/css/redesign.css', 'utf8')).toContain('--abs-radius: 16px')
 })
 it('COMP-DOC2-02 onglets documentation blocs', () => { expect(s).toContain('Documentation'); expect(s).toContain('Blocs') })
 it('COMP-DOC2-03 sources catalogue citees', () => { expect(s).toContain('Sources du catalogue') })
 it('COMP-DOC2-04 sidebar plafonnee', () => { expect(s).toContain('overflow-y:auto') })
})
