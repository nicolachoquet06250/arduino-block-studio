import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const read=(p:string)=>readFileSync(p,'utf8')
describe('correction etape 1 shell commun', () => {
  it('COMP-SHELL-01 sidebar menthe fond uni titre 34', () => { const s=read('app/components/saas/SaasShell.vue'); const d=read('app/pages/dashboard.vue'); expect(s).toContain('background-image: none'); expect(s).toContain('font-size: 34px'); expect(d).toContain('--abs-sidebar-client') })
  it('COMP-SHELL-02 admin clair bandeau jaune pale structure', () => { const s=read('app/components/saas/SaasShell.vue'); const a=read('app/pages/admin.vue'); expect(s).toContain('adminPill'); expect(s).toContain('#fde68a'); expect(a).toContain('--abs-sidebar-admin'); expect(s).toContain('#451a03') })
  it('COMP-SHELL-03 header avatar badge lien editeur site', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toContain('style.avatar'); expect(s).toContain('userBadge'); expect(s).toContain('editorLink') })
  it('COMP-SHELL-04 tokens sidebar contenu light dark', () => {
    const css = read('app/assets/css/redesign.css')
    const [base, system] = css.split('@media (prefers-color-scheme: dark)')
    expect(base).toContain('--abs-sidebar-client: #eef4f6')
    expect(base).toContain('--abs-sidebar-admin: #fef3c7')
    expect(base).toContain('--abs-content-admin: #0a0f1e')
    expect(system).toMatch(/\[data-theme="system"\][^{]*\{[^}]*--abs-content-admin: #0a0f1e/)
    expect(system).not.toMatch(/:root\s*\{[^}]*--abs-content-admin/)
  })
})
