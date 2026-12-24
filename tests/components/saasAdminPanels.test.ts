import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { SAAS_PLANS } from '#shared/saas/plans'
import { mergePlanPrices, type Pricing } from '#shared/saas/pricing'
import AdminPlansPanel from '~/components/saas/AdminPlansPanel.vue'
import AdminReceiptsChart from '~/components/saas/AdminReceiptsChart.vue'
import AdminSettingsPanel from '~/components/saas/AdminSettingsPanel.vue'

const pricing: Pricing = {
  plans: mergePlanPrices([]).plans, pricesSource: 'defaut', trialDays: 14, trialSource: 'environnement',
}

describe('Administration de la plateforme', () => {
  it('COMP-SAAS-ADMIN-01: encaissements mensuels nets et avoirs en heure de Paris', () => {
    const invoice = { userId: 1, currency: 'EUR', status: 'payee', kind: 'facture', amountCents: 900, createdAt: '2025-12-19T13:00:00Z' }
    const wrapper = mount(AdminReceiptsChart, { props: {
      today: new Date('2026-01-03T11:00:00Z'),
      invoices: [
        { ...invoice, id: 1, paidAt: '2025-12-31T23:30:00Z' },
        { ...invoice, id: 2, kind: 'avoir', status: 'rapprochee', amountCents: 200 },
        { ...invoice, id: 3, status: 'en_attente' },
        { ...invoice, id: 4, currency: 'USD' },
        { ...invoice, id: 5, createdAt: '2025-01-10T18:00:00Z' },
      ],
    } })
    const months = wrapper.findAll('li')
    expect(months).toHaveLength(12)
    expect(months[10]!.attributes('title')).toBe('décembre 2025 · -2 €')
    expect(months[10]!.find('[data-negative="true"]').exists()).toBe(true)
    expect(months[11]!.attributes('title')).toBe('janvier 2026 · 9 €')
    expect(wrapper.get('figcaption').text()).toContain('7 €')
  })

  it('COMP-SAAS-ADMIN-02: plafonds nuls, limites illimitées et brouillons des plans', async () => {
    const plans = SAAS_PLANS.map((plan, index) => ({ ...plan, id: index + 1 }))
    const wrapper = mount(AdminPlansPanel, { props: {
      plans, pricing, owner: false, readOnly: false,
      stripeCatalog: { mode: 'dev', dashboardUrl: '', prices: [], selections: [] },
    } })
    const form = wrapper.get('form[aria-label="Maker"]')
    const limits = form.findAll('input[type="number"]')
    await limits[0]!.setValue(0)
    await limits[1]!.setValue('')
    await wrapper.setProps({ plans: plans.map(plan => plan.code === 'classe_pro' ? { ...plan, maxCloudProjects: 25 } : plan) })
    await form.trigger('submit')
    expect(plans.find(plan => plan.code === 'maker')?.maxCloudProjects).toBeNull()
    expect(wrapper.emitted('save')).toEqual([[{
      id: plans.find(plan => plan.code === 'maker')?.id, name: 'Maker',
      body: { maxCloudProjects: 0, maxHistoryVersions: null },
    }]])
    await wrapper.setProps({ readOnly: true })
    await form.trigger('submit')
    expect(wrapper.emitted('save')).toHaveLength(1)
  })

  it('COMP-SAAS-ADMIN-03: durée de l’essai, désactivation et lecture seule', async () => {
    const wrapper = mount(AdminSettingsPanel, { props: { pricing, owner: true, readOnly: false, canFlags: true } })
    const toggle = wrapper.get('button[role="switch"]')
    const days = wrapper.get<HTMLInputElement>('input[type="number"]')
    await toggle.trigger('click')
    expect(days.element.value).toBe('0')
    await wrapper.get('form').trigger('submit')
    await toggle.trigger('click')
    expect(days.element.value).toBe('14')
    await days.setValue(91)
    await wrapper.get('form').trigger('submit')
    await days.setValue(21)
    await wrapper.setProps({ readOnly: true })
    expect(days.element.disabled).toBe(true)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toEqual([[0]])
  })
})
