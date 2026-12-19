import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import HelpSupportPanel from '~/components/saas/HelpSupportPanel.vue'
import DashboardSettingsSearch from '~/components/saas/DashboardSettingsSearch.vue'
import LocalAiSearchPreference from '~/components/saas/LocalAiSearchPreference.vue'
import DocsPage from '~/pages/docs/[[...slug]].vue'
import { docsHomeHref } from '~/services/docsCatalog'
import { LOCAL_AI_STORAGE_KEY } from '#shared/saas/localAiSearch'

/** Toggle activé + IA locale indisponible : Gemini en repli. */
function enableToggleLocalUnavailable() {
  window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
  ;(globalThis as any).LanguageModel = {
    availability: async () => 'unavailable',
    create: async () => { throw new Error('modèle local indisponible') },
  }
}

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
  delete (globalThis as any).LanguageModel
  vi.unstubAllGlobals()
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('recherche Gemini dans l’interface (serveur simulé)', () => {
  it('COMP-SAAS-GEMINI-01: aide RAG Gemini en streaming, sources citées, honnêteté serveur, sans IA locale', async () => {
    enableToggleLocalUnavailable()
    const fetchMock = mockGeminiServer()
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-help-search-input]').setValue('mes élèves doivent-ils payer ?')
    await flushPromises(); await nextTick()
    expect(wrapper.text()).toContain('IA locale indisponible')
    expect(wrapper.text()).toContain('envoyée à notre serveur')
    expect(wrapper.find('[data-help-ai-run]').exists()).toBe(false)
    await wrapper.get('[data-help-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-help-ai-result]')
    expect(result.text()).toContain('Réponse de Gemini en repli (IA locale indisponible)')
    expect(result.text()).toContain('Réponse Gemini progressive.')
    expect(result.text()).toContain('Sources citées')
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body)
    expect(body).toMatchObject({ useCase: 'help', stream: true })
    expect(body.candidates).toBeUndefined()
    wrapper.unmount()
  })

  it('COMP-SAAS-GEMINI-02: paramètres Gemini, navigation vers le réglage, erreur serveur avec repli mots-clés', async () => {
    enableToggleLocalUnavailable()
    mockGeminiServer()
    const wrapper = mount(DashboardSettingsSearch)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-search-input]').setValue('activer la double authentification')
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-settings-ai-result]')
    expect(result.text()).toContain('Réponse de Gemini en repli (IA locale indisponible)')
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
    expect(text).toContain('d’abord l’IA locale')
    expect(text).toContain('Gemini côté serveur prend le relais')
    expect(text).toContain('toggle reste toujours activable')
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-download]').element.disabled).toBe(true)
    // Toggle activable sans modèle local téléchargé, et il persiste.
    const toggle = wrapper.get<HTMLInputElement>('[data-local-ai-toggle]')
    expect(toggle.element.disabled).toBe(false)
    await toggle.setValue(true)
    expect(window.localStorage.getItem(LOCAL_AI_STORAGE_KEY)).toBe('true')
    wrapper.unmount()
  })

  it('COMP-SAAS-GEMINI-04: matrice moteurs, locale prioritaire, Gemini repli si indisponible et toggle activé, aucun appel si toggle désactivé', async () => {
    const fetchMock = mockGeminiServer()
    // Locale disponible + toggle activé : locale seule, aucun appel Gemini.
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    ;(globalThis as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => '{"answer":"Réponse locale prioritaire.","sources":[0]}',
        destroy: () => {},
      }),
    }
    const local = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await local.get('[data-help-search-input]').setValue('mes élèves doivent-ils payer ?')
    await flushPromises(); await nextTick()
    expect(local.find('[data-help-gemini-run]').exists()).toBe(false)
    await local.get('[data-help-ai-run]').trigger('click')
    await flushPromises(); await nextTick()
    expect(local.get('[data-help-ai-result]').text()).toContain('Réponse de l’IA locale')
    expect(fetchMock).not.toHaveBeenCalled()
    local.unmount()
    // Toggle désactivé : aucun bouton IA, aucun appel Gemini, mots-clés.
    window.localStorage.clear()
    const off = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await off.get('[data-help-search-input]').setValue('mes élèves doivent-ils payer ?')
    await flushPromises(); await nextTick()
    expect(off.find('[data-help-ai-run]').exists()).toBe(false)
    expect(off.find('[data-help-gemini-run]').exists()).toBe(false)
    expect(off.text()).toContain('désactivée dans les Préférences')
    expect(off.get('[data-help-keyword-results]').text()).toContain('Mes élèves doivent-ils payer ?')
    expect(fetchMock).not.toHaveBeenCalled()
    off.unmount()
    // Locale indisponible + toggle activé : Gemini en repli (appel serveur).
    enableToggleLocalUnavailable()
    const fallback = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await fallback.get('[data-help-search-input]').setValue('mes élèves doivent-ils payer ?')
    await flushPromises(); await nextTick()
    expect(fallback.find('[data-help-ai-run]').exists()).toBe(false)
    await fallback.get('[data-help-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fallback.get('[data-help-ai-result]').text()).toContain('Gemini en repli')
    fallback.unmount()
  })

  it('COMP-SAAS-GEMINI-05: documentation IA uniquement connecté et activé, sinon recherche classique sans bouton ni appel', async () => {
    window.history.replaceState(null, '', docsHomeHref)
    const mountDocs = async () => {
      const wrapper = mount(DocsPage, { attachTo: document.body })
      await flushPromises(); await nextTick()
      const panel = wrapper.get('#docs-panel-documentation')
      await panel.get<HTMLInputElement>('input[type="search"]').setValue('architecture')
      await flushPromises(); await nextTick()
      return { wrapper, panel }
    }
    // Déconnecté, toggle activé, locale disponible : classique seule.
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    ;(globalThis as any).LanguageModel = {
      availability: async () => 'available',
      create: async () => ({ prompt: async () => '{"answer":"x","sources":[0]}', destroy: () => {} }),
    }
    const disconnectedFetch = vi.fn(async () => new Response('{}', { status: 401 }))
    vi.stubGlobal('fetch', disconnectedFetch)
    const disconnected = await mountDocs()
    expect(disconnected.panel.find('[data-local-ai-search]').exists()).toBe(false)
    expect(disconnected.panel.find('[data-gemini-run]').exists()).toBe(false)
    expect(disconnected.panel.findAll('nav a').length).toBeGreaterThan(0)
    expect(disconnectedFetch.mock.calls.every(([url]) => String(url).includes('/api/auth/session'))).toBe(true)
    disconnected.wrapper.unmount()
    // Connecté, toggle désactivé : classique seule, aucun bouton IA.
    window.localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))
    const disabled = await mountDocs()
    expect(disabled.panel.find('[data-local-ai-search]').exists()).toBe(false)
    expect(disabled.panel.findAll('nav a').length).toBeGreaterThan(0)
    disabled.wrapper.unmount()
    // Connecté, toggle activé, locale indisponible : Gemini en repli.
    enableToggleLocalUnavailable()
    const aiFetch = vi.fn(async (url: string, init?: { body: string }) => {
      if (String(url).includes('/api/auth/session')) return new Response('{}', { status: 200 })
      const body = JSON.parse(init!.body) as { candidates: unknown[] }
      const done = { engine: 'gemini', model: 'gemini-3.5-flash-lite', answer: 'Réponse docs Gemini.', sources: [body.candidates[0]] }
      return new Response(`event: done\ndata: ${JSON.stringify(done)}\n\n`,
        { status: 200, headers: { 'content-type': 'text/event-stream' } })
    })
    vi.stubGlobal('fetch', aiFetch)
    const connected = await mountDocs()
    expect(connected.panel.find('[data-local-ai-run]').exists()).toBe(false)
    await connected.panel.get('[data-gemini-run]').trigger('click')
    await flushPromises(); await nextTick()
    expect(connected.panel.get('[data-local-ai-result]').text()).toContain('Réponse docs Gemini.')
    expect(connected.panel.get('[data-local-ai-result]').text()).toContain('Gemini en repli')
    connected.wrapper.unmount()
  }, 30_000)
})
