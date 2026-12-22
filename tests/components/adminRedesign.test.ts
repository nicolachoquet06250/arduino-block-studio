import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountAdmin } from './adminFixture'

afterEach(() => { vi.unstubAllGlobals() })
const admin = () => readFileSync('app/pages/admin.vue', 'utf8')
describe('admin redesign lot 4', () => {
  it('COMP-ADMIN-01 affiche les quatorze sections autorisées et suit les URL', async () => {
    const { wrapper, route } = await mountAdmin()
    const keys = ['kpi', 'users', 'subscriptions', 'plans', 'promos', 'flags', 'projects',
      'support', 'admins', 'audit', 'settings', 'legal-mentions', 'legal-cgv', 'legal-confidentialite']
    const sections = wrapper.findAll('#admin-sections button')
    expect(sections).toHaveLength(keys.length)
    for (const [i, key] of keys.entries()) {
      route.query.tab = key
      await nextTick()
      expect(wrapper.get('[data-admin-tab]').attributes('data-admin-tab')).toBe(key)
      expect(sections[i]!.attributes('aria-current')).toBe('page')
    }
    route.query.tab = 'inconnu'
    await nextTick()
    expect(wrapper.find('[data-admin-tab=kpi]').exists()).toBe(true)
    wrapper.unmount()
    const limited = await mountAdmin('support')
    expect(limited.wrapper.find('[data-admin-tab=users]').exists()).toBe(true)
    expect(limited.wrapper.get('#admin-sections').text()).not.toContain('Mentions légales')
    expect(limited.wrapper.get('#admin-sections').text()).not.toContain('Plans & prix')
    limited.wrapper.unmount()
  })
  it('COMP-ADMIN-02 affiche barre basse mobile quatre sections et burger', async () => {
    const { wrapper, route } = await mountAdmin()
    const shortcuts = wrapper.findAll('nav[aria-label="Sections principales"] button')
    expect(shortcuts.map(button => button.text())).toEqual(['Vue d’ensemble', 'Utilisateurs', 'Paiements', 'Support'])
    await shortcuts[1]!.trigger('click')
    expect(wrapper.find('[data-admin-tab=users]').exists()).toBe(true)
    const trigger = wrapper.get('button[aria-controls="admin-sections"]')
    await trigger.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('true')
    await wrapper.findAll('#admin-sections button').find(button => button.text().includes('CGV'))!.trigger('click')
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(route.query.tab).toBe('legal-cgv')
    expect(wrapper.find('[data-admin-tab=legal-cgv]').exists()).toBe(true)
    await trigger.trigger('click')
    await wrapper.get('#admin-sections').trigger('keydown', { key: 'Escape' })
    expect(trigger.attributes('aria-expanded')).toBe('false')
    wrapper.unmount()
  })
  it('COMP-ADMIN-03 garde bandeau super admin et accent amber', () => {
    const s = admin()
    expect(readFileSync('app/components/saas/SaasShell.vue', 'utf8')).toContain('Super admin'); expect(s).toContain('--abs-amber')
  })
  it('COMP-ADMIN-04 garde recherches admin sans IA', async () => {
    const { wrapper, route } = await mountAdmin()
    route.query = { tab: 'users', q: 'aLiCe' }
    await nextTick()
    const field = wrapper.get('input[aria-label="Rechercher un utilisateur"]')
    expect((field.element as HTMLInputElement).value).toBe('aLiCe')
    expect(wrapper.get('[data-admin-tab]').text()).toContain('Alice')
    expect(wrapper.get('[data-admin-tab]').text()).not.toContain('Bao')
    await field.setValue('')
    expect(wrapper.get('[data-admin-tab]').text()).toContain('Bao')
    await wrapper.get('[data-admin-tab=users] li button').trigger('click')
    await nextTick()
    expect(wrapper.get('[data-admin-tab]').attributes('data-admin-tab')).toBe('support')
    expect((wrapper.get('[data-moderation-search]').element as HTMLInputElement).value).toBe('alice@example.invalid')
    expect(admin().toLowerCase()).not.toContain('recherche par ia')
    wrapper.unmount()
  })
})
