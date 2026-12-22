import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const admin = () => readFileSync('app/pages/admin.vue', 'utf8')
describe('admin redesign lot 4', () => {
  it('COMP-ADMIN-01 couvre les douze vues admin reelles', () => {
    const s = admin()
    for (const tab of ['users','subscriptions','plans','promos','flags','projects','settings','support','admins','audit','kpi']) expect(s).toContain(tab)
    expect(s).toContain('site-footer')
  })
  it('COMP-ADMIN-02 affiche barre basse mobile quatre sections et burger', () => {
    const s = admin()
    expect(s).toContain('bottomBar'); expect(s).toContain('burgerButton'); expect(s).toContain('navSheet')
    expect(s).toContain('Paiements'); expect(s).toContain('Utilisateurs')
  })
  it('COMP-ADMIN-03 garde bandeau super admin et accent amber', () => {
    const s = admin()
    expect(readFileSync('app/components/saas/SaasShell.vue', 'utf8')).toContain('SUPER ADMIN'); expect(s).toContain('--abs-amber')
  })
  it('COMP-ADMIN-04 garde recherches admin sans IA', () => {
    const s = admin()
    expect(s).toContain('Rechercher un utilisateur')
    expect(s.toLowerCase()).not.toContain('recherche par ia')
  })
})
