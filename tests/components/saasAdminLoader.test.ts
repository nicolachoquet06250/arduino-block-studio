import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import AdminPage from '~/pages/admin.vue'

// SPEC-88 : loader plein écran pendant les actions d'administration
// (demande Nicolas 2026-12-19, ex. ajouter un rôle). Action lente
// simulée par promesse différée : overlay + libellé + aria-busy
// pendant, disparition en succès comme en erreur, double soumission
// bloquée.
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

function deferred<T>() {
  let resolve!: (v: T) => void
  let reject!: (e: any) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

function mountAdmins(action: () => Promise<any>) {
  const calls: { url: string, options: any }[] = []
  const fetchMock = vi.fn(async (url: string, options: any = {}) => {
    calls.push({ url, options })
    if (url === '/api/auth/session')
      return { adminRole: 'proprietaire', totpEnabled: true, user: { id: 1, displayName: 'Nicolas' } }
    if (url === '/api/admin/users')
      return { users: [{ id: 7, email: 'cible@exemple.fr', displayName: 'Cible', planCode: 'decouverte', status: 'actif', adminRole: null }] }
    if ((url === '/api/admin/admins' && options.method === 'POST') || url.startsWith('/api/admin/admins/'))
      return action()
    if (url === '/api/admin/admins')
      return { admins: [
        { id: 1, userId: 1, role: 'proprietaire', isOwner: true, cognitoGroup: null, email: 'nicolas@exemple.fr', displayName: 'Nicolas' },
        { id: 2, userId: 8, role: 'support', isOwner: false, cognitoGroup: 'support', email: 'rita@exemple.fr', displayName: 'Rita' },
      ] }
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

async function designate(wrapper: ReturnType<typeof mountAdmins>['wrapper']) {
  const selects = wrapper.findAll('select')
  await selects[0]!.setValue(7)
  await selects[1]!.setValue('support')
  await wrapper.get('form').trigger('submit')
  expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
  await wrapper.get('[data-admin-confirm]').trigger('click')
  await nextTick()
}

describe('loader plein écran des actions administration (SPEC-88)', () => {
  it('COMP-SAAS-LOADER-01: ajout de rôle lent affiche overlay plein écran, libellé et aria-busy, puis disparaît en succès', async () => {
    const d = deferred<any>()
    const { wrapper } = mountAdmins(() => d.promise)
    await flushPromises(); await nextTick()
    expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
    await designate(wrapper)
    const loader = wrapper.get('[data-admin-loader]')
    expect(loader.text()).toContain('Ajout du rôle en cours…')
    expect(loader.attributes('role')).toBe('status')
    expect(wrapper.get('[aria-busy="true"]')).toBeTruthy()
    d.resolve({ note: 'Rôle Support attribué et groupe Cognito « support » synchronisé.' })
    await flushPromises(); await nextTick()
    expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('groupe Cognito « support » synchronisé')
  })

  it('COMP-SAAS-LOADER-02: retrait de rôle en erreur fait disparaître le loader et affiche l’erreur', async () => {
    const d = deferred<any>()
    const { wrapper } = mountAdmins(() => d.promise)
    await flushPromises(); await nextTick()
    const revoke = wrapper.findAll('button').find(b => b.text() === 'Révoquer')
    await revoke!.trigger('click'); await nextTick()
    expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
    await wrapper.get('[data-admin-confirm]').trigger('click')
    expect(wrapper.get('[data-admin-loader]').text()).toContain('Retrait du rôle en cours…')
    d.reject({ data: { statusMessage: 'Échec Cognito simulé.' } })
    await flushPromises(); await nextTick()
    expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Échec Cognito simulé.')
  })

  it('COMP-SAAS-LOADER-03: double soumission pendant le loader ne déclenche qu’un seul appel', async () => {
    const d = deferred<any>()
    const { wrapper, calls } = mountAdmins(() => d.promise)
    await flushPromises(); await nextTick()
    await designate(wrapper)
    await wrapper.get('form').trigger('submit'); await nextTick()
    const revoke = wrapper.findAll('button').find(b => b.text() === 'Révoquer')
    await revoke!.trigger('click'); await nextTick()
    expect(wrapper.find('[data-admin-confirm]').exists()).toBe(false)
    expect(calls.filter(x => x.url === '/api/admin/admins' && x.options.method === 'POST')).toHaveLength(1)
    expect(calls.some(x => x.options.method === 'DELETE')).toBe(false)
    d.resolve({ note: 'ok' })
    await flushPromises(); await nextTick()
    expect(wrapper.find('[data-admin-loader]').exists()).toBe(false)
  })
})
