import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import HelpSupportPanel from '~/components/saas/HelpSupportPanel.vue'
import DashboardSettingsSearch from '~/components/saas/DashboardSettingsSearch.vue'
import LocalAiSearchPreference from '~/components/saas/LocalAiSearchPreference.vue'

// SPEC-85 : serveur /api/ai/search simulé (SSE), aucune vraie clé.
function mockGeminiServer() {
  const fetchMock = vi.fn(async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body) as { useCase: string, stream: boolean }
    const source = body.useCase === 'settings'
      ? { title: 'Sécurité', sourcePath: 'Mon compte', href: '', excerpt: 'Double authentification TOTP.', tab: 'security' }
      : { title: 'Mes élèves doivent-ils payer ?', sourcePath: 'Questions fréquentes', href: '', excerpt: 'Non.', tab: 'classes' }
    const done = { engine: 'gemini', model: 'gemini-3.5-flash-lite', answer: 'Réponse Gemini progressive.', sources: [source] }
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const encoder = new TextEncoder()
        controller.enqueue(encoder.encode('event: delta\ndata: {"text":"Réponse Gemini "}\n\n'))
        controller.enqueue(encoder.encode('event: delta\ndata: {"text":"progressive."}\n\n'))
        controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify(done)}\n\n`))
        controller.close()
      },
    })
    return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('recherche Gemini dans l’interface (serveur simulé)', () => {
  it('COMP-SAAS-GEMINI-01: aide RAG Gemini en streaming, sources citées, honnêteté serveur, sans IA locale', async () => {
    const fetchMock = mockGeminiServer()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-help-search-input]').setValue('mes élèves doivent-ils payer ?')
    await flushPromises(); await nextTick()
    expect(wrapper.text()).toContain('envoyée à notre serveur')
    expect(wrapper.find('[data-help-ai-run]').exists()).toBe(false)
    await wrapper.get('[data-help-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-help-ai-result]')
    expect(result.text()).toContain('Réponse de Gemini (serveur)')
    expect(result.text()).toContain('Réponse Gemini progressive.')
    expect(result.text()).toContain('Sources citées')
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body)
    expect(body).toMatchObject({ useCase: 'help', stream: true })
    expect(body.candidates).toBeUndefined()
    wrapper.unmount()
  })

  it('COMP-SAAS-GEMINI-02: paramètres Gemini, navigation vers le réglage, erreur serveur avec repli mots-clés', async () => {
    mockGeminiServer()
    const wrapper = mount(DashboardSettingsSearch)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-search-input]').setValue('activer la double authentification')
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-settings-ai-result]')
    expect(result.text()).toContain('Réponse de Gemini (serveur)')
    await result.get('button').trigger('click')
    expect(wrapper.emitted('navigate')).toEqual([['security']])
    wrapper.unmount()

    vi.stubGlobal('fetch', vi.fn(async () => new Response(
      JSON.stringify({ statusMessage: 'Gemini non configuré : NUXT_GEMINI_API_KEY absent.', data: { code: 'not_configured' } }),
      { status: 503, headers: { 'content-type': 'application/json' } },
    )))
    const failing = mount(DashboardSettingsSearch)
    await flushPromises(); await nextTick()
    await failing.get('[data-settings-search-input]').setValue('thème sombre')
    await flushPromises(); await nextTick()
    await failing.get('[data-settings-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    expect(failing.get('[data-settings-ai-result]').text()).toContain('Recherche Gemini impossible')
    expect(failing.get('[data-settings-keyword-results]').text()).toContain('Préférences')
    failing.unmount()
  })

  it('COMP-SAAS-GEMINI-03: préférences, Gemini principal annoncé, IA locale conservée en alternative sans serveur', async () => {
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    const text = wrapper.get('[data-local-ai-preference]').text()
    expect(text).toContain('Gemini côté serveur')
    expect(text).toContain('clé API reste côté serveur')
    expect(text).toContain('alternative sans serveur')
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-download]').element.disabled).toBe(true)
    wrapper.unmount()
  })
})
