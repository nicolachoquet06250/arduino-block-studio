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
    if (url === '/api/admin/users') return { users: [
      { id: 1, displayName: 'Alice' }, { id: 2, displayName: 'Bao' },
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
