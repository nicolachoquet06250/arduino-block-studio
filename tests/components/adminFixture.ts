import './nuxtAutoImport'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { vi } from 'vitest'
import AdminPage from '~/pages/admin.vue'

export async function mountAdmin(role = 'proprietaire') {
  const route = reactive({ query: { tab: 'kpi', q: '' } })
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('useSeoMeta', vi.fn())
  vi.stubGlobal('navigateTo', vi.fn((path: string) => {
    route.query.tab = new URL(path, 'https://test.invalid').searchParams.get('tab') ?? 'kpi'
  }))
  vi.stubGlobal('$fetch', vi.fn(async (url: string) => {
    if (url === '/api/auth/session')
      return { user: { id: 8, displayName: 'Test' }, adminRole: role, totpEnabled: true }
    if (url === '/api/admin/overview') return {
      users: 42, projects: 17, mrrCents: 5200, subscriptions: 12, byPlan: { maker: 3, classe_pro: 9 },
    }
    if (url === '/api/admin/subscriptions') {
      const now = new Date()
      const current = now.toISOString()
      const previous = new Date(now.getFullYear(), now.getMonth() - 1, 15).toISOString()
      return { invoices: [
        { id: 1, kind: 'facture', status: 'payee', amountCents: 3200, paidAt: previous, createdAt: previous },
        { id: 2, kind: 'avoir', status: 'rapprochee', amountCents: 1200, issuedAt: previous, createdAt: previous },
        { id: 3, kind: 'facture', status: 'payee', amountCents: 4000, paidAt: current, createdAt: current },
        { id: 4, kind: 'facture', status: 'en_attente', amountCents: 4000, createdAt: current },
      ] }
    }
    if (url === '/api/admin/projects') return { projects: [
      { id: 8, name: 'Feu', ownerEmail: 'alice@example.invalid', updatedAt: '2026-03-08T10:00:00Z', visibility: 'partage_lecture' },
    ] }
    if (url === '/api/admin/users') return { users: [
      { id: 1, displayName: 'Alice', email: 'alice@example.invalid' }, { id: 2, displayName: 'Bao', email: 'bao@example.invalid' },
    ] }
    return {}
  }))
  const wrapper = mount(AdminPage, {
    global: { stubs: { SaasShell: { template: '<main><slot /></main>' }, LegalPageEditorPanel: true } },
  })
  await flushPromises()
  await nextTick()
  return { wrapper, route }
}
