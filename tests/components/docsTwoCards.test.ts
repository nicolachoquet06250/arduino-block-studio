import { describe,it,expect } from 'vitest'; import { readFileSync } from 'node:fs';
const s=readFileSync('app/pages/docs/[[...slug]].vue','utf8');
describe('correction etape 5 documentation deux cartes', () => {
 it('COMP-DOC2-01 deux cartes rayon 20', () => { expect(s).toContain('.sidebar{border:1px solid var(--abs-line);border-radius:20px}'); expect(s).toContain('.content{background:var(--abs-surface)') })
 it('COMP-DOC2-02 onglets documentation blocs', () => { expect(s).toContain('Documentation'); expect(s).toContain('Blocs') })
 it('COMP-DOC2-03 sources catalogue citees', () => { expect(s).toContain('Sources du catalogue') })
 it('COMP-DOC2-04 sidebar plafonnee', () => { expect(s).toContain('overflow-y:auto') })
})
