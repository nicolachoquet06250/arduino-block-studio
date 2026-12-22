import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import { DASHBOARD_TABS, dashboardTabPath } from '#shared/saas/dashboardTabs'
import { encodeCloudProject } from '#shared/saas/cloudProject'
import DashboardProjectPreview from '~/components/saas/DashboardProjectPreview.vue'
import DashboardSettingsSearch from '~/components/saas/DashboardSettingsSearch.vue'

const read = (path: string) => readFileSync(path, 'utf8')
const dashboard = read('app/pages/dashboard.vue')

describe('dashboard client lot 3', () => {
  it('COMP-DASH-01 couvre les dix vues du dashboard client', async () => {
    expect(DASHBOARD_TABS).toHaveLength(10)
    for (const { key, slug } of DASHBOARD_TABS) {
      expect(dashboardTabPath(key)).toBe('/dashboard/' + slug)
      expect(dashboard).toContain("tab === '" + key + "'")
    }
    expect(dashboard).toContain('site-footer')
    const preview = mount(DashboardProjectPreview, { props: { blocks: [] } })
    await nextTick()
    const colors = () => preview.findAll('[data-color]').map(item => item.attributes('data-color'))
    expect(colors()).toEqual(['setup', 'loop'])
    const blocks = [
      { key: 'setup', children: [{ key: 'delay' }] },
      { key: 'invalid' },
      { key: 'loop', children: [{ key: 'if' }, { key: 'delay' }, { key: 'if' }] },
    ]
    await preview.setProps({ blocks: encodeCloudProject({ name: 'Feu', blocks, activeFunctionId: null }) })
    expect(colors()).toEqual(['setup', 'delay', 'loop', 'logic', 'delay'])
    expect(dashboard).toContain("path: '/editor/', query: { projet: p.id }")
  })
  it('COMP-DASH-02 affiche barre basse mobile quatre sections et burger', () => {
    expect(dashboard).toContain('bottomBar')
    expect(dashboard).toContain('burgerButton')
    expect(dashboard).toContain('navSheet')
    expect(dashboard).toContain('aria-controls="dashboard-navigation"')
    expect(dashboard).toContain("canManageClasses.value ? 'classes' : 'subscription'")
    expect(dashboard).toContain('v-for="key in mobileShortcuts"')
    expect(dashboard).toContain('@keydown.esc="dismissMobileNav"')
  })
  it('COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente', () => {
    expect(dashboard).toContain('GRATUIT')
    expect(dashboard).toContain('planBadgeCurrent')
    expect(dashboard).toContain('flatSection')
    expect(dashboard).toContain('Résumé de la commande')
    expect(dashboard).toContain('query: { plan: code, periode: billingPeriod }')
    expect(dashboard).toContain(':checked="checkoutPlan.code === p.code"')
    expect(dashboard).toContain(':disabled="!subInfo.billingConfigured || !acceptTerms"')
  })
  it('COMP-DASH-04 garde recherche reglage et icone format PDF', async () => {
    expect(dashboard).toContain('/api/me/invoices/')
    expect(dashboard).toContain('PDF')
    expect(read('app/components/saas/LocalAiSearchPreference.vue')).toContain('Non mesurable')
    const search = mount(DashboardSettingsSearch, { props: { availableTabs: ['security'] } })
    await nextTick()
    expect(search.text()).toContain('recherche par mots-clés')
    await search.get('[data-settings-search-input]').setValue('authentification')
    const links = search.findAll('[data-settings-keyword-results] button')
    expect(links).toHaveLength(1)
    await links[0]!.trigger('click')
    expect(search.emitted('navigate')).toEqual([['security']])
    search.unmount()
  })
})
