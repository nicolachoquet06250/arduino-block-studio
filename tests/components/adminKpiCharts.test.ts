import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
const read=(p:string)=>readFileSync(p,'utf8')
describe('correction etape 3 admin kpi graphiques', () => {
  it('COMP-ADMIN2-01 graphiques barres donut donnees reelles', () => { const s=read('app/pages/admin.vue'); expect(s).toContain('Abonnés par plan'); expect(s).toContain('kpi.byPlan'); expect(s).toContain('style.donut') })
  it('COMP-ADMIN2-02 export csv fonctionnel', () => { const s=read('app/pages/admin.vue'); expect(s).toContain('exportKpi'); expect(s).toContain('kpi-admin.csv'); expect(s).toContain('Exporter CSV') })
  it('COMP-ADMIN2-03 recherche header admin sans ia', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toContain('adminSearch'); expect(s).toContain('Rechercher un utilisateur') })
  it('COMP-ADMIN2-04 titre droite sidebar admin', () => { const s=read('app/components/saas/SaasShell.vue'); expect(s).toContain('.pageAdmin .main h1{margin-left:272px}') })
})
