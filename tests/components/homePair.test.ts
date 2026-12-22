import { describe,it,expect } from 'vitest'; import { readFileSync,existsSync } from 'node:fs';
const s=readFileSync('app/pages/index.vue','utf8');
describe('reconstruction page 1 home paire', () => {
 it('COMP-HOME2-01 mention sans compte', () => { expect(s).toContain('Sans compte') })
 it('COMP-HOME2-02 titre taille frame', () => { expect(s).toContain('font-size:2.75rem') })
 it('COMP-HOME2-03 paire desktop committee', () => { expect(existsSync('docs/redesign-paires/home-desktop-light.png')).toBe(true) })
 it('COMP-HOME2-04 paire mobile committee', () => { expect(existsSync('docs/redesign-paires/home-mobile-light.png')).toBe(true) })
})
