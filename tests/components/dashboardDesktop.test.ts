import { describe,it,expect } from 'vitest'; import { readFileSync } from 'node:fs';
const read=(p:string)=>readFileSync(p,'utf8');
describe('correction etape 4 dashboard desktop', () => {
 it('COMP-DASH2-01 aplatissement reel preferences', () => { const s=read('app/components/saas/ThemePreferenceCards.vue'); expect(s).not.toContain('cards'); expect(s).toContain('options') })
 it('COMP-DASH2-02 aplatissement reel aide', () => { const s=read('app/components/saas/HelpSupportPanel.vue'); expect(s).not.toContain('cards'); expect(s).toContain('grid') })
 it('COMP-DASH2-03 badge plan reel et email header', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toContain('userMeta'); expect(s).toContain('userEmail'); const d=read('app/pages/dashboard.vue'); expect(d).toContain('subInfo?.plan?.name') })
 it('COMP-DASH2-04 titre droite sidebar client', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toContain('<BrandMark :title-suffix="titleSuffix" :context="title" />'); expect(s).toContain('.pageClient .main { background: var(--abs-content-client); }'); expect(s).not.toContain('margin-left: 240px') })
})
