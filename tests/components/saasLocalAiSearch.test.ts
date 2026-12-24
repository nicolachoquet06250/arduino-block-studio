import './nuxtAutoImport'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import LocalAiSearchPreference from '~/components/saas/LocalAiSearchPreference.vue'
import DocsPage from '~/pages/docs/[[...slug]].vue'
import HelpSupportPanel from '~/components/saas/HelpSupportPanel.vue'
import DashboardSettingsSearch from '~/components/saas/DashboardSettingsSearch.vue'
import { docsHomeHref } from '~/services/docsCatalog'
import { LOCAL_AI_STORAGE_KEY } from '#shared/saas/localAiSearch'

function mockLanguageModel(availability: string, options: {
  createImpl?: (opts: any) => Promise<any>
  promptResult?: string
} = {}) {
  const create = vi.fn(options.createImpl ?? (async (opts: any) => {
    opts?.monitor?.({ addEventListener: (_t: string, listener: any) => listener({ loaded: 0.5 }) })
    return {
      prompt: vi.fn(async () => options.promptResult ?? '{"answer":"Réponse du modèle local.","sources":[0]}'),
      destroy: vi.fn(),
    }
  }))
  ;(globalThis as any).LanguageModel = { availability: vi.fn(async () => availability), create }
  return create
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  delete (globalThis as any).LanguageModel
  for (const key of ['userAgent', 'deviceMemory', 'hardwareConcurrency', 'userAgentData'])
    delete (window.navigator as any)[key]
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('préférence recherche par IA locale', () => {
  it('COMP-SAAS-IA-01: navigateur sans API, bouton désactivé, contraintes expliquées, toggle toujours activable', async () => {
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-local-ai-status]').text()).toContain('ne propose pas l’API LanguageModel')
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-download]').element.disabled).toBe(true)
    expect(wrapper.get<HTMLInputElement>('[data-local-ai-toggle]').element.disabled).toBe(false)
    const constraints = wrapper.get('[data-local-ai-constraints]').text()
    expect(constraints).toContain('Chrome 148')
    expect(constraints).toContain('22 Go')
    expect(constraints).toContain('16 Go de RAM')
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-02: incompatible unavailable, bouton désactivé et explication honnête sans diagnostic', async () => {
    mockLanguageModel('unavailable')
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-local-ai-status]').text()).toContain('Chrome ne précise pas quelle contrainte bloque')
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-download]').element.disabled).toBe(true)
    expect(wrapper.get<HTMLInputElement>('[data-local-ai-toggle]').element.disabled).toBe(false)
    expect(wrapper.find('[data-local-ai-constraints]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-03: téléchargeable, aucun téléchargement sans clic, progression puis modèle prêt et toggle actif', async () => {
    let availability = 'downloadable'
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    const create = vi.fn(async (opts: any) => {
      opts.monitor({ addEventListener: (_t: string, listener: any) => listener({ loaded: 0.42 }) })
      await gate
      availability = 'available'
      return { prompt: vi.fn(), destroy: vi.fn() }
    })
    ;(globalThis as any).LanguageModel = { availability: vi.fn(async () => availability), create }
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    // Libellé exact au chargement (Nicolas 2026-12-19) : prise en
    // charge de l'API, installation du modèle non promise.
    expect(wrapper.get('[data-local-ai-status]').text()).toBe(
      'Votre navigateur prend en charge l’IA locale. Chrome vérifiera si le modèle peut être installé.')
    const button = wrapper.get<HTMLButtonElement>('[data-local-ai-download]')
    expect(button.element.disabled).toBe(false)
    expect(create).not.toHaveBeenCalled()
    expect(wrapper.get<HTMLInputElement>('[data-local-ai-toggle]').element.disabled).toBe(false)
    await button.trigger('click')
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-local-ai-progress]').attributes('value')).toBe('42')
    expect(wrapper.text()).toContain('42 %')
    release()
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-local-ai-ready]').text()).toContain('Modèle prêt')
    expect(wrapper.get<HTMLInputElement>('[data-local-ai-toggle]').element.disabled).toBe(false)
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-04: modèle prêt, toggle activé puis désactivé, préférence locale persistée', async () => {
    mockLanguageModel('available')
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    const toggle = wrapper.get<HTMLInputElement>('[data-local-ai-toggle]')
    expect(toggle.element.disabled).toBe(false)
    expect(toggle.element.checked).toBe(false)
    await toggle.setValue(true)
    expect(window.localStorage.getItem(LOCAL_AI_STORAGE_KEY)).toBe('true')
    await toggle.setValue(false)
    expect(window.localStorage.getItem(LOCAL_AI_STORAGE_KEY)).toBeNull()
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-05: échec de téléchargement affiché clairement, toggle toujours activable', async () => {
    mockLanguageModel('downloadable', {
      createImpl: async () => { throw new Error('NotAllowedError simulée') },
    })
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-local-ai-download]').trigger('click')
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-local-ai-error]').text()).toContain('Téléchargement du modèle impossible')
    expect(wrapper.get<HTMLInputElement>('[data-local-ai-toggle]').element.disabled).toBe(false)
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-06: recherche documentation branchée sur le modèle local, sources réelles du catalogue', async () => {
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    mockLanguageModel('available')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))
    window.history.replaceState(null, '', docsHomeHref)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      await flushPromises(); await nextTick()
      const panel = wrapper.get('#docs-panel-documentation')
      await panel.get<HTMLInputElement>('input[type="search"]').setValue('architecture')
      await flushPromises(); await nextTick()
      const run = panel.get('[data-local-ai-run]')
      await run.trigger('click')
      await flushPromises(); await nextTick()
      const result = panel.get('[data-local-ai-result]')
      expect(result.text()).toContain('Réponse du modèle local.')
      expect(result.text()).toContain('Sources du catalogue utilisées')
      expect(result.find('a[href^="/docs/"]').exists()).toBe(true)
    } finally { wrapper.unmount() }
  })

  it('COMP-SAAS-IA-07: toggle désactivé, repli propre sur la recherche par mots-clés existante', async () => {
    mockLanguageModel('available')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))
    window.history.replaceState(null, '', docsHomeHref)
    const wrapper = mount(DocsPage, { attachTo: document.body })
    try {
      await flushPromises(); await nextTick()
      const panel = wrapper.get('#docs-panel-documentation')
      await panel.get<HTMLInputElement>('input[type="search"]').setValue('architecture')
      await flushPromises(); await nextTick()
      expect(panel.find('[data-local-ai-run]').exists()).toBe(false)
      expect(panel.findAll('nav a').length).toBeGreaterThan(0)
    } finally { wrapper.unmount() }
  })

  it('COMP-SAAS-IA-08: RAG aide, réponse fondée sur le contenu réel et source citée avec navigation', async () => {
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    mockLanguageModel('available', {
      promptResult: '{"answer":"Non, vos élèves ne paient pas.","sources":[0]}',
    })
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-help-search-input]').setValue('mes élèves doivent-ils payer ?')
    await flushPromises(); await nextTick()
    await wrapper.get('[data-help-ai-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-help-ai-result]')
    expect(result.text()).toContain('Non, vos élèves ne paient pas.')
    expect(result.text()).toContain('Sources citées')
    expect(result.text()).toContain('Questions fréquentes')
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-09: RAG aide hors contenu, honnêteté sans invention, repli mots-clés si toggle désactivé', async () => {
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    const create = mockLanguageModel('available')
    const wrapper = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-help-search-input]').setValue('recette de cuisine au chocolat')
    await flushPromises(); await nextTick()
    await wrapper.get('[data-help-ai-run]').trigger('click')
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-help-ai-result]').text()).toContain('ne couvrent pas cette question')
    expect(create).not.toHaveBeenCalled()
    wrapper.unmount()
    window.localStorage.clear()
    const fallback = mount(HelpSupportPanel)
    await flushPromises(); await nextTick()
    await fallback.get('[data-help-search-input]').setValue('élèves payer')
    await flushPromises(); await nextTick()
    expect(fallback.find('[data-help-ai-run]').exists()).toBe(false)
    expect(fallback.get('[data-help-keyword-results]').text()).toContain('Mes élèves doivent-ils payer ?')
    fallback.unmount()
  })

  it('COMP-SAAS-IA-10: recherche paramètres IA en langage naturel, navigation vers le réglage', async () => {
    window.localStorage.setItem(LOCAL_AI_STORAGE_KEY, 'true')
    mockLanguageModel('available', {
      promptResult: '{"answer":"La double authentification se gère dans Sécurité.","sources":[0]}',
    })
    const wrapper = mount(DashboardSettingsSearch)
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-search-input]').setValue('activer la double authentification')
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-ai-run]').trigger('click')
    await flushPromises(); await nextTick()
    const result = wrapper.get('[data-settings-ai-result]')
    expect(result.text()).toContain('Sécurité')
    await result.get('button').trigger('click')
    expect(wrapper.emitted('navigate')).toEqual([['security']])
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-11: recherche paramètres sans IA, repli mots-clés et navigation', async () => {
    const wrapper = mount(DashboardSettingsSearch, { props: { availableTabs: ['profile', 'preferences', 'security'] } })
    await flushPromises(); await nextTick()
    await wrapper.get('[data-settings-search-input]').setValue('thème sombre')
    await flushPromises(); await nextTick()
    expect(wrapper.find('[data-settings-ai-run]').exists()).toBe(false)
    const results = wrapper.get('[data-settings-keyword-results]')
    expect(results.text()).toContain('Préférences')
    await results.get('button').trigger('click')
    expect(wrapper.emitted('navigate')).toEqual([['preferences']])
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-12: incompatible, barres vertes si critère OK, rouges sinon, grise si non mesurable', async () => {
    mockLanguageModel('unavailable')
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36',
    })
    Object.defineProperty(window.navigator, 'deviceMemory', { configurable: true, value: 4 })
    Object.defineProperty(window.navigator, 'hardwareConcurrency', { configurable: true, value: 8 })
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick(); await flushPromises(); await nextTick()
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-download]').element.disabled).toBe(true)
    const criterion = (id: string) => wrapper.get(`[data-local-ai-criterion="${id}"]`)
    // Chrome 150 / Windows et 8 cœurs : verts. Palier RAM 4 Go : rouge.
    // Disque et VRAM : gris non mesurables, jamais calculés depuis un quota.
    expect(criterion('browser').attributes('data-status')).toBe('ok')
    expect(criterion('cores').attributes('data-status')).toBe('ok')
    expect(criterion('storage').attributes('data-status')).toBe('unknown')
    expect(criterion('storage').attributes('data-kind')).toBe('unmeasurable')
    expect(criterion('storage').text()).toContain('Non mesurable dans le navigateur')
    expect(criterion('storage').text()).toContain('22 Go d’espace libre')
    expect(wrapper.get('[data-local-ai-bar="storage"]').attributes('aria-valuenow')).toBeUndefined()
    expect(criterion('ram').attributes('data-status')).toBe('ko')
    expect(criterion('ram').text()).toContain('16 Go de RAM')
    // VRAM non mesurable : gris, aucun verdict, barre non quantifiée.
    expect(criterion('gpu').attributes('data-status')).toBe('unknown')
    expect(criterion('gpu').attributes('data-kind')).toBe('unmeasurable')
    expect(criterion('gpu').text()).toContain('Non mesurable')
    expect(wrapper.get('[data-local-ai-bar="gpu"]').attributes('aria-valuenow')).toBeUndefined()
    // Remplissages proportionnels au seuil de chaque critère.
    expect(wrapper.get('[data-local-ai-bar="browser"]').attributes('aria-valuenow')).toBe('100')
    expect(wrapper.get('[data-local-ai-bar="ram"]').attributes('aria-valuenow')).toBe('25')
    expect(wrapper.get('[data-local-ai-bar="cores"]').attributes('aria-valuenow')).toBe('100')
    expect(wrapper.text()).toContain('verte')
    expect(wrapper.text()).toContain('rouge')
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-13: aucune progression signalée par Chrome, message espace libre et réessai fonctionnel', async () => {
    let availability = 'downloadable'
    let attempts = 0
    let firstSignal: AbortSignal | undefined
    const create = vi.fn((opts: any) => {
      attempts += 1
      if (attempts === 1) {
        // Chrome silencieux : monitor enregistré, aucun événement de
        // progression, create() ne se termine qu'à l'annulation.
        firstSignal = opts.signal
        opts.monitor({ addEventListener: () => {} })
        return new Promise((_resolve, reject) => {
          opts.signal.addEventListener('abort', () =>
            reject(new DOMException('annulé', 'AbortError')))
        })
      }
      opts.monitor({ addEventListener: (_t: string, listener: any) => listener({ loaded: 1 }) })
      availability = 'available'
      return Promise.resolve({ prompt: vi.fn(), destroy: vi.fn() })
    })
    ;(globalThis as any).LanguageModel = { availability: vi.fn(async () => availability), create }
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    expect(wrapper.get('[data-local-ai-status]').text()).toBe(
      'Votre navigateur prend en charge l’IA locale. Chrome vérifiera si le modèle peut être installé.')
    vi.useFakeTimers()
    await wrapper.get('[data-local-ai-download]').trigger('click')
    await nextTick()
    expect(wrapper.find('[data-local-ai-stalled]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(29_000)
    await nextTick()
    expect(wrapper.find('[data-local-ai-stalled]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1_000)
    await nextTick()
    // 30 s sans progression : tentative annulée, interface débloquée,
    // message invitant à vérifier l'espace libre, réessai proposé.
    expect(firstSignal?.aborted).toBe(true)
    const stalled = wrapper.get('[data-local-ai-stalled]')
    expect(stalled.text()).toContain('aucune progression')
    expect(stalled.text()).toContain('Vérifiez l’espace libre')
    expect(stalled.text()).toContain('22 Go')
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-retry]').element.disabled).toBe(false)
    expect(wrapper.get<HTMLButtonElement>('[data-local-ai-download]').element.disabled).toBe(false)
    expect(wrapper.get<HTMLInputElement>('[data-local-ai-toggle]').element.disabled).toBe(false)
    expect(wrapper.find('[data-local-ai-error]').exists()).toBe(false)
    vi.useRealTimers()
    await nextTick()
    // click() natif : trigger() reste accroché au scheduler des fake timers.
    wrapper.get<HTMLButtonElement>('[data-local-ai-retry]').element.click()
    await nextTick()
    await flushPromises(); await nextTick()
    expect(create).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-local-ai-stalled]').exists()).toBe(false)
    expect(wrapper.get('[data-local-ai-ready]').text()).toContain('Modèle prêt')
    wrapper.unmount()
  })

  it('COMP-SAAS-IA-14: chaque progression signalée réarme le délai, un pourcentage figé ne le réarme pas', async () => {
    let emit: ((loaded: number) => void) | undefined
    const create = vi.fn((opts: any) => {
      opts.monitor({
        addEventListener: (_t: string, listener: any) => {
          emit = loaded => listener({ loaded })
          listener({ loaded: 0.42 })
        },
      })
      return new Promise((_resolve, reject) => {
        opts.signal.addEventListener('abort', () =>
          reject(new DOMException('annulé', 'AbortError')))
      })
    })
    ;(globalThis as any).LanguageModel = {
      availability: vi.fn(async () => 'downloadable'), create,
    }
    const wrapper = mount(LocalAiSearchPreference)
    await flushPromises(); await nextTick()
    vi.useFakeTimers()
    await wrapper.get('[data-local-ai-download]').trigger('click')
    await nextTick()
    expect(wrapper.get('[data-local-ai-progress]').attributes('value')).toBe('42')
    // 29 s, puis progression réelle à 50 % : le délai repart de zéro.
    await vi.advanceTimersByTimeAsync(29_000)
    emit?.(0.5)
    await nextTick()
    await vi.advanceTimersByTimeAsync(29_000)
    await nextTick()
    expect(wrapper.find('[data-local-ai-stalled]').exists()).toBe(false)
    // Même pourcentage répété : aucune progression, pas de réarmement.
    emit?.(0.5)
    await vi.advanceTimersByTimeAsync(1_000)
    await nextTick()
    expect(wrapper.find('[data-local-ai-stalled]').exists()).toBe(true)
    expect(wrapper.get('[data-local-ai-progress]').attributes('value')).toBe('50')
    wrapper.unmount()
  })
})
