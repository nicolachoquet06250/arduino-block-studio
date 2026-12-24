import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import AdminPage from '~/pages/admin.vue'

// SPEC-86 : onglet « Super admins & rôles » — groupe Cognito du même
// nom affiché, note serveur de synchronisation affichée telle quelle
// (succès comme avertissement partiel), règle expliquée et confirmation
// obligatoire avant toute écriture.
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

function mountAdmins(postResult: any) {
  const calls: { url: string, options: any }[] = []
  const fetchMock = vi.fn(async (url: string, options: any = {}) => {
    calls.push({ url, options })
    if (url === '/api/auth/session')
      return { adminRole: 'proprietaire', totpEnabled: true, user: { id: 1, displayName: 'Nicolas' } }
    if (url === '/api/admin/users')
      return { users: [{ id: 7, email: 'cible@exemple.fr', displayName: 'Cible', planCode: 'decouverte', status: 'actif', adminRole: null }] }
    if (url === '/api/admin/admins' && options.method === 'POST') return postResult
    if (url === '/api/admin/admins')
      return { admins: [
        { id: 1, userId: 1, role: 'proprietaire', isOwner: true, cognitoGroup: null, email: 'nicolas@exemple.fr', displayName: 'Nicolas' },
        { id: 2, userId: 8, role: 'super_admin_readonly', isOwner: false, cognitoGroup: 'super-admin-readonly', email: 'rita@exemple.fr', displayName: 'Rita' },
      ] }
    if (url.startsWith('/api/admin/admins/')) return { revoked: true, note: 'Rôle révoqué et utilisateur retiré du groupe Cognito « super-admin-readonly ».' }
    if (url === '/api/admin/plans') return { plans: [], pricing: null, stripe: null }
    if (url === '/api/admin/subscriptions') return { subscriptions: [], invoices: [] }
    if (url === '/api/admin/promo-codes') return { promoCodes: [] }
    if (url === '/api/admin/feature-flags') return { flags: [] }
    if (url === '/api/admin/audit') return { entries: [] }
    if (url === '/api/admin/support') return { users: [], history: [], suspended: [], totalUsers: 0 }
    if (url === '/api/admin/projects') return { projects: [] }
    if (url === '/api/admin/overview') return {}
    return null
  })
  vi.stubGlobal('$fetch', fetchMock)
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('useSeoMeta', vi.fn())
  vi.stubGlobal('useRoute', () => ({ query: { tab: 'admins' }, fullPath: '/admin?tab=admins' }))
  vi.stubGlobal('navigateTo', vi.fn())
  const wrapper = mount(AdminPage, {
    global: {
      stubs: {
        SaasShell: { template: '<div><slot name="dashboard" /></div>' },
        AdminFrame: { template: '<div><slot /></div>' },
      },
      config: { globalProperties: { $fetch: fetchMock } },
    },
  })
  return { wrapper, calls }
}

describe('administration rôles et groupes Cognito (SPEC-86)', () => {
  it('COMP-SAAS-ROLES-01: groupe Cognito du même nom affiché et règle de synchronisation expliquée', async () => {
    const { wrapper } = mountAdmins({})
    await flushPromises(); await nextTick()
    expect(wrapper.text()).toContain('Super admins & rôles')
    expect(wrapper.text()).toContain('groupe Cognito « super-admin-readonly »')
    expect(wrapper.text()).toContain('non révocable')
    expect(wrapper.text()).toContain('attribuer un rôle ajoute la personne au groupe Cognito du même nom')
    expect(wrapper.text()).toContain('effet à sa prochaine connexion')
    expect(wrapper.text()).not.toContain('Pensez au groupe Cognito')
    const owner = wrapper.findAll('li').find(row => row.text().includes('nicolas@exemple.fr'))
    expect(owner).toBeDefined()
    expect(owner!.find('button').exists()).toBe(false)
    expect(wrapper.get('table[aria-label="Permissions par rôle"]').text()).toContain('Propriétaire seul')
  })

  it('COMP-SAAS-ROLES-02: désignation affiche la note serveur de synchronisation groupe', async () => {
    const { wrapper, calls } = mountAdmins({
      admin: { id: 3, userId: 7, role: 'support' },
      cognito: { group: 'support', createdGroup: true, removedGroups: [], warnings: [] },
      note: 'Rôle Support attribué et groupe Cognito « support » synchronisé (groupe créé).',
    })
    await flushPromises(); await nextTick()
    const selects = wrapper.findAll('select')
    await selects[0]!.setValue(7)
    await selects[1]!.setValue('support')
    await wrapper.get('form').trigger('submit')
    expect(calls.some(x => x.options.method === 'POST')).toBe(false)
    await wrapper.get('[data-admin-confirm]').trigger('click')
    await flushPromises(); await nextTick()
    const post = calls.find(x => x.url === '/api/admin/admins' && x.options.method === 'POST')
    expect(post!.options.body).toEqual({ userId: 7, role: 'support' })
    expect(wrapper.text()).toContain('groupe Cognito « support » synchronisé (groupe créé)')
  })

  it('COMP-SAAS-ROLES-03: révocation affiche le retrait du groupe Cognito', async () => {
    const { wrapper, calls } = mountAdmins({})
    await flushPromises(); await nextTick()
    const revoke = wrapper.findAll('button').find(b => b.text() === 'Révoquer')
    expect(revoke).toBeTruthy()
    await revoke!.trigger('click')
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.text()).toContain('rita@exemple.fr')
    await dialog.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
    await revoke!.trigger('click')
    expect(calls.some(x => x.options.method === 'DELETE')).toBe(false)
    await wrapper.get('[data-admin-confirm]').trigger('click')
    await flushPromises(); await nextTick()
    expect(calls.some(x => x.url === '/api/admin/admins/8' && x.options.method === 'DELETE')).toBe(true)
    expect(wrapper.text()).toContain('retiré du groupe Cognito « super-admin-readonly »')
  })
})
