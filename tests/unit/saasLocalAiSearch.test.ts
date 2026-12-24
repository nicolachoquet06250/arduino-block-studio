import { describe, expect, it, vi } from 'vitest'
import {
  LOCAL_AI_CONSTRAINTS,
  LOCAL_AI_DOWNLOADABLE_STATUS,
  LOCAL_AI_NO_PROGRESS_MESSAGE,
  LOCAL_AI_NO_PROGRESS_TIMEOUT_MS,
  buildLocalAiCriteria,
  parseLocalAiUserAgent,
  localAiCanDownload,
  localAiCanToggle,
  localAiCompatible,
  resolveAiEngine,
  parseLocalAiEnabled,
  readLocalAiEnabled,
  writeLocalAiEnabled,
} from '#shared/saas/localAiSearch'
import {
  buildLocalAiPrompt,
  checkLocalAiState,
  collectLocalAiDeviceSignals,
  downloadLocalAiModel,
  languageModelApi,
  parseLocalAiAnswer,
  searchWithLocalAi,
  selectLocalAiCandidates,
  type LanguageModelApi,
} from '~/services/localAiSearch'
import { HELP_ENTRIES, HELP_FAQS } from '#shared/saas/helpContent'
import { SETTINGS_CATALOG } from '#shared/saas/settingsCatalog'

const fakeApi = (availability: unknown, promptResult = '{"answer":"Réponse locale.","sources":[0]}') => {
  const destroy = vi.fn()
  const api: LanguageModelApi = {
    availability: vi.fn(async () => availability),
    create: vi.fn(async (options) => {
      options?.monitor?.({
        addEventListener: (_type, listener) => { listener({ loaded: 0.42 }); listener({ loaded: 1 }) },
      })
      return { prompt: vi.fn(async () => promptResult), destroy }
    }),
  }
  return { api, destroy }
}
const entries = [
  { title: 'Brancher un servomoteur', sourcePath: 'docs/blocks/servo.md', href: '/docs/blocks/servo/', content: 'Le branchement du servomoteur utilise un signal PWM sur la broche 9.' },
  { title: 'Lire un capteur', sourcePath: 'docs/blocks/capteur.md', href: '/docs/blocks/capteur/', content: 'Lecture analogique du capteur de lumière.' },
]

describe('recherche par IA locale (service)', () => {
  it('UNIT-SAAS-IA-01: états Chrome mappés sans téléchargement, API absente ou en erreur distinguées', async () => {
    for (const state of ['unavailable', 'downloadable', 'downloading', 'available'] as const) {
      const { api } = fakeApi(state)
      await expect(checkLocalAiState(api)).resolves.toBe(state)
      expect(api.create).not.toHaveBeenCalled()
    }
    await expect(checkLocalAiState(undefined)).resolves.toBe('unsupported')
    await expect(checkLocalAiState(fakeApi('valeur-inconnue').api)).resolves.toBe('unavailable')
    const broken: LanguageModelApi = {
      availability: async () => { throw new Error('boom') },
      create: async () => { throw new Error('boom') },
    }
    await expect(checkLocalAiState(broken)).resolves.toBe('error')
    expect(languageModelApi({})).toBeUndefined()
    expect(languageModelApi({ LanguageModel: fakeApi('available').api })).toBeDefined()
  })

  it('UNIT-SAAS-IA-02: bouton téléchargement et toggle selon compatibilité, contraintes officielles citées', () => {
    expect(localAiCompatible('downloadable')).toBe(true)
    expect(localAiCompatible('downloading')).toBe(true)
    expect(localAiCompatible('available')).toBe(true)
    expect(localAiCompatible('unavailable')).toBe(false)
    expect(localAiCompatible('unsupported')).toBe(false)
    expect(localAiCanDownload('downloadable')).toBe(true)
    expect(localAiCanDownload('downloading')).toBe(true)
    expect(localAiCanDownload('available')).toBe(false)
    expect(localAiCanDownload('unavailable')).toBe(false)
    // Toggle toujours activable, même sans modèle local téléchargé.
    for (const state of ['checking', 'unsupported', 'unavailable', 'downloadable', 'downloading', 'available', 'error'] as const)
      expect(localAiCanToggle(state)).toBe(true)
    // Matrice moteur : locale prioritaire, Gemini repli si locale
    // indisponible + toggle activé, aucune IA si toggle désactivé.
    expect(resolveAiEngine(true, 'available')).toBe('local')
    for (const state of ['unsupported', 'unavailable', 'downloadable', 'downloading', 'error'] as const)
      expect(resolveAiEngine(true, state)).toBe('gemini')
    expect(resolveAiEngine(true, 'checking')).toBe('checking')
    for (const state of ['available', 'unavailable', 'checking'] as const)
      expect(resolveAiEngine(false, state)).toBe('off')
    const constraints = LOCAL_AI_CONSTRAINTS.join(' ')
    expect(constraints).toContain('Chrome 148')
    expect(constraints).toContain('22 Go')
    expect(constraints).toContain('4 Go de VRAM')
    expect(constraints).toContain('16 Go de RAM')
    expect(constraints).toContain('Windows 10 ou 11')
  })

  it('UNIT-SAAS-IA-03: téléchargement explicite avec progression, session fermée, disponibilité revérifiée', async () => {
    const progress: number[] = []
    const { api, destroy } = fakeApi('available')
    await expect(downloadLocalAiModel(p => progress.push(p), api)).resolves.toBe('available')
    expect(progress).toEqual([42, 100])
    expect(api.create).toHaveBeenCalledTimes(1)
    expect(destroy).toHaveBeenCalledTimes(1)
    await expect(downloadLocalAiModel(() => {}, undefined)).rejects.toThrow('absente')
  })

  it('UNIT-SAAS-IA-04: préférence locale persistée, stockage bloqué sans crash', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value) },
      removeItem: (key: string) => { store.delete(key) },
    }
    expect(readLocalAiEnabled(storage)).toBe(false)
    writeLocalAiEnabled(storage, true)
    expect(readLocalAiEnabled(storage)).toBe(true)
    writeLocalAiEnabled(storage, false)
    expect(readLocalAiEnabled(storage)).toBe(false)
    expect(parseLocalAiEnabled('true')).toBe(true)
    expect(parseLocalAiEnabled('oui')).toBe(false)
    const blocked = {
      getItem: () => { throw new Error('bloqué') },
      setItem: () => { throw new Error('bloqué') },
      removeItem: () => { throw new Error('bloqué') },
    }
    expect(readLocalAiEnabled(blocked)).toBe(false)
    expect(() => writeLocalAiEnabled(blocked, true)).not.toThrow()
  })

  it('UNIT-SAAS-IA-05: présélection des extraits du catalogue, prompt borné aux extraits réels', () => {
    const candidates = selectLocalAiCandidates(entries, 'comment brancher un servomoteur PWM ?')
    expect(candidates[0]?.title).toBe('Brancher un servomoteur')
    expect(candidates[0]?.excerpt).toContain('PWM')
    expect(selectLocalAiCandidates(entries, 'zzzqqq')).toEqual([])
    expect(selectLocalAiCandidates(entries, '   ')).toEqual([])
    const prompt = buildLocalAiPrompt('question ?', candidates)
    expect(prompt).toContain('[0] Brancher un servomoteur')
    expect(prompt).toContain('sans inventer')
  })

  it('UNIT-SAAS-IA-06: réponse parsée, sources inventées rejetées, illisible en erreur pour repli', async () => {
    const candidates = selectLocalAiCandidates(entries, 'servomoteur capteur')
    const parsed = parseLocalAiAnswer('Voici : {"answer":"Utilisez le PWM.","sources":[0,99,"x",0]}', candidates)
    expect(parsed.answer).toBe('Utilisez le PWM.')
    expect(parsed.sources).toEqual([candidates[0]])
    expect(() => parseLocalAiAnswer('pas du json', candidates)).toThrow('illisible')
    expect(() => parseLocalAiAnswer('{"answer":"","sources":[]}', candidates)).toThrow('vide')
    const { api, destroy } = fakeApi('available', '{"answer":"Réponse locale.","sources":[0]}')
    await expect(searchWithLocalAi('servomoteur ?', candidates, api))
      .resolves.toMatchObject({ answer: 'Réponse locale.' })
    expect(destroy).toHaveBeenCalled()
    await expect(searchWithLocalAi('x', [], api)).rejects.toThrow('Aucun extrait')
    await expect(searchWithLocalAi('x', candidates, undefined)).rejects.toThrow('absente')
  })

  it('UNIT-SAAS-IA-07: RAG aide fondé sur le contenu réel, sections citées, rien hors catalogue', () => {
    expect(HELP_FAQS).toHaveLength(5)
    const candidates = selectLocalAiCandidates(HELP_ENTRIES.map(entry => ({
      title: entry.title, sourcePath: entry.section, href: entry.href ?? '',
      content: entry.content, tab: entry.tab,
    })), 'mes élèves doivent-ils payer pour la session ?')
    expect(candidates[0]?.title).toBe('Mes élèves doivent-ils payer ?')
    expect(candidates[0]?.sourcePath).toBe('Questions fréquentes')
    expect(candidates[0]?.excerpt).toContain('Découverte')
    // Question hors contenu d'aide : aucun extrait, donc aucune réponse inventée.
    expect(selectLocalAiCandidates(HELP_ENTRIES.map(entry => ({
      title: entry.title, sourcePath: entry.section, href: '', content: entry.content,
    })), 'recette de cuisine au chocolat')).toEqual([])
  })

  it('UNIT-SAAS-IA-08: catalogue paramètres complet, requête naturelle vers le bon réglage', () => {
    const tabs = SETTINGS_CATALOG.map(entry => entry.tab)
    expect(tabs).toEqual(expect.arrayContaining(
      ['profile', 'subscription', 'invoices', 'security', 'preferences', 'help']))
    expect(new Set(tabs).size).toBe(tabs.length)
    const candidates = selectLocalAiCandidates(SETTINGS_CATALOG.map(entry => ({
      title: entry.title, sourcePath: entry.group, href: '', content: entry.content, tab: entry.tab,
    })), 'je veux activer la double authentification')
    expect(candidates[0]?.tab).toBe('security')
    const theme = selectLocalAiCandidates(SETTINGS_CATALOG.map(entry => ({
      title: entry.title, sourcePath: entry.group, href: '', content: entry.content, tab: entry.tab,
    })), 'changer le thème sombre')
    expect(theme[0]?.tab).toBe('preferences')
  })

  it('UNIT-SAAS-IA-09: indicateurs par critère, vert si OK, rouge sinon, gris sans verdict si non mesurable', () => {
    const byId = (signals: Parameters<typeof buildLocalAiCriteria>[0]) =>
      Object.fromEntries(buildLocalAiCriteria(signals).map(c => [c.id, c]))
    // Appareil conforme sur les critères mesurables : vert partout sauf GPU.
    const ok = byId({
      browserName: 'Chrome', chromeVersion: 150, osLabel: 'Windows 11', osSupported: true,
      deviceMemoryGb: 16, hardwareConcurrency: 8,
      gpuName: 'GPU simulé',
    })
    expect(ok.browser).toMatchObject({ status: 'ok', kind: 'measured', ratio: 1 })
    // Disque jamais calculé depuis storage.estimate() (quota artificiel
    // Chrome 148) : non mesurable, aucun verdict même si tout le reste est vert.
    expect(ok.storage).toMatchObject({ status: 'unknown', kind: 'unmeasurable', ratio: null })
    expect(ok.storage.valueLabel).toContain('Non mesurable')
    expect(ok.storage.detail).toContain('explorateur de fichiers')
    expect(ok.ram).toMatchObject({ status: 'ok', kind: 'estimate' })
    expect(ok.cores).toMatchObject({ status: 'ok', kind: 'measured', ratio: 1 })
    // VRAM jamais exposée : aucun verdict, aucune barre quantifiée.
    expect(ok.gpu).toMatchObject({ status: 'unknown', kind: 'unmeasurable', ratio: null })
    expect(ok.gpu.valueLabel).toContain('GPU simulé')

    // Appareil insuffisant : rouge sur chaque critère mesurable/estimé.
    const ko = byId({
      browserName: 'Chrome', chromeVersion: 120, osLabel: 'Windows 10', osSupported: true,
      deviceMemoryGb: 4, hardwareConcurrency: 2,
    })
    expect(ko.browser.status).toBe('ko')
    expect(ko.browser.ratio).toBeCloseTo(120 / 148)
    expect(ko.storage).toMatchObject({ status: 'unknown', kind: 'unmeasurable', ratio: null })
    expect(ko.ram).toMatchObject({ status: 'ko', ratio: 0.25 })
    expect(ko.cores).toMatchObject({ status: 'ko', ratio: 0.5 })
    expect(ko.gpu.status).toBe('unknown')

    // Non mesurable / non concluant : jamais de fausse couleur de verdict.
    const unknown = byId({ browserName: 'Chrome', chromeVersion: 150, osLabel: 'macOS' })
    expect(unknown.browser.status).toBe('unknown') // système non confirmé
    expect(unknown.storage).toMatchObject({ status: 'unknown', kind: 'unmeasurable', ratio: null })
    expect(unknown.ram).toMatchObject({ status: 'unknown', kind: 'unmeasurable', ratio: null })
    expect(unknown.cores).toMatchObject({ status: 'unknown', kind: 'unmeasurable', ratio: null })
    // Palier deviceMemory 8 (machine 12 Go par exemple) : rouge, sous 16.
    const tier8 = byId({ deviceMemoryGb: 8 })
    expect(tier8.ram).toMatchObject({ status: 'ko', kind: 'estimate', ratio: 0.5 })
    expect(tier8.ram.valueLabel).toContain('Palier navigateur')
    // Mobile et autre navigateur : rouge même avec un Chrome récent.
    expect(byId({ browserName: 'Chrome', chromeVersion: 150, mobile: true, osSupported: false })
      .browser.status).toBe('ko')
    expect(byId({ browserName: 'Firefox' }).browser).toMatchObject({ status: 'ko', ratio: 0 })
    expect(byId({}).browser).toMatchObject({ status: 'unknown', ratio: null })
  })

  it('UNIT-SAAS-IA-10: signaux navigateur collectés localement, user-agent et userAgentData distingués', async () => {
    const windows = parseLocalAiUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36')
    expect(windows).toMatchObject({ browserName: 'Chrome', chromeVersion: 150, osSupported: true })
    const mac = parseLocalAiUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36')
    expect(mac.chromeVersion).toBe(150)
    expect(mac.osSupported).toBeUndefined() // version macOS figée dans le user-agent
    expect(parseLocalAiUserAgent('Mozilla/5.0 (Linux; Android 15) Chrome/150.0.0.0 Mobile'))
      .toMatchObject({ mobile: true, osSupported: false })
    expect(parseLocalAiUserAgent('Mozilla/5.0 Firefox/140.0').browserName).toBe('Firefox')
    expect(parseLocalAiUserAgent('Mozilla/5.0 (Windows NT 10.0) Chrome/150.0.0.0 Edg/150.0.0.0')
      .browserName).toBe('Microsoft Edge')

    const fakeNavigator = {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/149.0.0.0 Safari/537.36',
      deviceMemory: 8,
      hardwareConcurrency: 10,
      storage: { estimate: async () => ({ quota: 30e9, usage: 5e9 }) },
      userAgentData: {
        mobile: false,
        brands: [{ brand: 'Google Chrome', version: '150' }],
        getHighEntropyValues: async () => ({
          platform: 'macOS', platformVersion: '14.2.1', uaFullVersion: '150.0.1.2', mobile: false,
        }),
      },
    } as unknown as Navigator
    const signals = await collectLocalAiDeviceSignals(fakeNavigator)
    expect(signals).toMatchObject({
      browserName: 'Chrome', chromeVersion: 150, osLabel: 'macOS 14.2.1', osSupported: true,
      deviceMemoryGb: 8, hardwareConcurrency: 10,
    })
    // API absentes ou en échec : signaux absents, aucun chiffre inventé.
    const bare = await collectLocalAiDeviceSignals({
      userAgent: '',
    } as unknown as Navigator)
    expect(bare.deviceMemoryGb).toBeUndefined()
    expect(bare.hardwareConcurrency).toBeUndefined()
  })

  it('UNIT-SAAS-IA-11: libellé téléchargeable exact, absence de progression bornée, signal d’annulation transmis à create', async () => {
    // Libellé exact demandé par Nicolas le 2026-12-19 : prise en
    // charge de l'API, sans promettre que le modèle s'installera.
    expect(LOCAL_AI_DOWNLOADABLE_STATUS).toBe(
      'Votre navigateur prend en charge l’IA locale. Chrome vérifiera si le modèle peut être installé.')
    expect(LOCAL_AI_NO_PROGRESS_TIMEOUT_MS).toBe(30_000)
    expect(LOCAL_AI_NO_PROGRESS_MESSAGE).toContain('aucune progression')
    expect(LOCAL_AI_NO_PROGRESS_MESSAGE).toContain('espace libre')
    expect(LOCAL_AI_NO_PROGRESS_MESSAGE).toContain('réessayez')
    // Le signal d'annulation du watchdog arrive bien dans create(),
    // et son rejet (AbortError) se propage à l'appelant.
    const controller = new AbortController()
    let seenSignal: AbortSignal | undefined
    const api: LanguageModelApi = {
      availability: vi.fn(async () => 'downloadable'),
      create: vi.fn((options) => {
        seenSignal = options?.signal
        return new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new DOMException('annulé', 'AbortError')))
        })
      }),
    }
    const pending = downloadLocalAiModel(() => {}, api, controller.signal)
    expect(seenSignal).toBe(controller.signal)
    controller.abort()
    await expect(pending).rejects.toThrow('annulé')
  })
})
