import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildAiMessages, parseAiAnswer, selectAiCandidates } from '#shared/saas/aiSearch'
import { HELP_ENTRIES } from '#shared/saas/helpContent'
import { SETTINGS_CATALOG } from '#shared/saas/settingsCatalog'
import {
  GEMINI_INTERACTIONS_ENDPOINT,
  GEMINI_MODEL,
  GeminiError,
  buildGeminiRequestBody,
  callGeminiSearch,
  createRateLimiter,
  extractInteractionText,
  interactionDeltaText,
  partialAnswerText,
  streamGeminiSearch,
  type GeminiFetch,
} from '../../server/utils/gemini'
import { searchWithGemini, searchWithGeminiComplete } from '~/services/geminiSearch'

// SPEC-85 : API Gemini Interactions simulée, jamais de vraie clé.
const FAKE_KEY = 'cle-factice-de-test'
const candidates = selectAiCandidates(HELP_ENTRIES.map(entry => ({
  title: entry.title, sourcePath: entry.section, href: entry.href ?? '',
  content: entry.content, tab: entry.tab,
})), 'mes élèves doivent-ils payer ?', 6)
const jsonAnswer = JSON.stringify({ answer: 'Non, vos élèves ne paient pas.', sources: [0, 99] })

const sseStream = (chunks: string[]) => new ReadableStream<Uint8Array>({
  start(controller) {
    const encoder = new TextEncoder()
    for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
    controller.close()
  },
})
const deltaEvent = (text: string) =>
  `event: step.delta\ndata: ${JSON.stringify({ index: 1, delta: { type: 'text', text }, event_type: 'step.delta' })}\n\n`

describe('recherche Gemini serveur (Interactions, simulée)', () => {
  it('UNIT-SAAS-GEMINI-01: modèle gemini-3.5-flash-lite, corps Interactions par usage, store false, JSON structuré', () => {
    expect(GEMINI_MODEL).toBe('gemini-3.5-flash-lite')
    expect(GEMINI_INTERACTIONS_ENDPOINT).toBe('https://generativelanguage.googleapis.com/v1beta/interactions')
    for (const useCase of ['help', 'settings', 'documentation', 'blocks'] as const) {
      const body = buildGeminiRequestBody(useCase, 'question ?', candidates, true)
      expect(body.model).toBe('gemini-3.5-flash-lite')
      expect(body.store).toBe(false)
      expect(body.stream).toBe(true)
      expect(body.input).toContain('Question : question ?')
      expect(body.input).toContain('[0]')
      expect(body.system_instruction).toContain('uniquement')
      expect(body.response_format.mime_type).toBe('application/json')
      // SPEC-87 : artefacts SVG/Mermaid pour l'aide seulement,
      // les autres usages restent bridés à {answer, sources}.
      expect(body.response_format.schema.required).toEqual(
        useCase === 'help' ? ['answer', 'sources', 'artifacts'] : ['answer', 'sources'])
    }
    // Prompts distincts par usage.
    const systems = (['help', 'settings', 'documentation', 'blocks'] as const)
      .map(useCase => buildAiMessages(useCase, 'q', candidates).system)
    expect(new Set(systems).size).toBe(4)
    expect(systems[0]).toContain('Aide / Support')
    expect(systems[1]).toContain('réglage')
    expect(systems[3]).toContain('bloc')
    expect(buildGeminiRequestBody('help', 'q', candidates).stream).toBeUndefined()
  })

  it('UNIT-SAAS-GEMINI-02: réponse complète Interactions, clé en en-tête seulement, sources bornées aux extraits', async () => {
    const fetchFn = vi.fn<GeminiFetch>(async () => ({
      ok: true, status: 200,
      json: async () => ({
        status: 'completed', model: GEMINI_MODEL,
        steps: [
          { type: 'thought', signature: 'x' },
          { type: 'model_output', content: [{ type: 'text', text: jsonAnswer }] },
        ],
      }),
    }))
    const result = await callGeminiSearch({
      apiKey: FAKE_KEY, useCase: 'help', query: 'mes élèves doivent-ils payer ?', candidates, fetchFn,
    })
    expect(result.answer).toContain('ne paient pas')
    expect(result.sources).toHaveLength(1)
    expect(result.sources[0]).toBe(candidates[0])
    const [url, init] = fetchFn.mock.calls[0]!
    expect(url).toBe(GEMINI_INTERACTIONS_ENDPOINT)
    expect(url).not.toContain(FAKE_KEY)
    expect(init.headers['x-goog-api-key']).toBe(FAKE_KEY)
    expect(init.body).not.toContain(FAKE_KEY)
    expect(JSON.parse(init.body).model).toBe('gemini-3.5-flash-lite')
  })

  it('UNIT-SAAS-GEMINI-03: streaming SSE Interactions, deltas texte accumulés, progression et résultat validé', async () => {
    const half = Math.floor(jsonAnswer.length / 2)
    const fetchFn = vi.fn<GeminiFetch>(async () => ({
      ok: true, status: 200, json: async () => ({}),
      body: sseStream([
        'event: interaction.created\ndata: {"event_type":"interaction.created"}\n\n',
        deltaEvent(jsonAnswer.slice(0, half)),
        deltaEvent(jsonAnswer.slice(half)),
        'event: interaction.completed\ndata: {"event_type":"interaction.completed"}\n\n',
      ]),
    }))
    const progress: string[] = []
    const result = await streamGeminiSearch({
      apiKey: FAKE_KEY, useCase: 'help', query: 'élèves payer ?', candidates, fetchFn,
      onProgress: raw => progress.push(partialAnswerText(raw)),
    })
    expect(result.answer).toContain('ne paient pas')
    expect(progress.length).toBe(2)
    expect(progress[1]).toContain('ne paient pas')
    expect(fetchFn.mock.calls[0]![0]).toBe(`${GEMINI_INTERACTIONS_ENDPOINT}?alt=sse`)
    expect(JSON.parse(fetchFn.mock.calls[0]![1].body).stream).toBe(true)
    expect(interactionDeltaText('{"event_type":"step.delta","delta":{"type":"thought_signature","signature":"x"}}')).toBeNull()
    expect(interactionDeltaText('pas du json')).toBeNull()
  })

  it('UNIT-SAAS-GEMINI-04: absence de clé, erreur amont, timeout et réponse illisible sans jamais exposer la clé', async () => {
    const never = vi.fn<GeminiFetch>(async () => { throw new Error('ne doit pas être appelé') })
    await expect(callGeminiSearch({ apiKey: ' ', useCase: 'help', query: 'q', candidates, fetchFn: never }))
      .rejects.toMatchObject({ code: 'not_configured' })
    expect(never).not.toHaveBeenCalled()
    const upstream = vi.fn<GeminiFetch>(async () => ({ ok: false, status: 429, json: async () => ({}) }))
    const error = await callGeminiSearch({ apiKey: FAKE_KEY, useCase: 'help', query: 'q', candidates, fetchFn: upstream })
      .catch((e: unknown) => e as GeminiError)
    expect(error).toBeInstanceOf(GeminiError)
    expect(error.code).toBe('upstream')
    expect(error.message).not.toContain(FAKE_KEY)
    const hanging = vi.fn<GeminiFetch>((_url, init) => new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => reject(new Error('aborted')))
    }))
    await expect(callGeminiSearch({ apiKey: FAKE_KEY, useCase: 'help', query: 'q', candidates, fetchFn: hanging, timeoutMs: 5 }))
      .rejects.toMatchObject({ code: 'timeout' })
    expect(() => extractInteractionText({ status: 'failed', steps: [] })).toThrow('non terminée')
    expect(() => extractInteractionText({ status: 'completed', steps: [] })).toThrow('vide')
    expect(() => parseAiAnswer('pas de json', candidates)).toThrow('illisible')
  })

  it('UNIT-SAAS-GEMINI-05: extraction progressive du champ answer depuis un JSON partiel streamé', () => {
    expect(partialAnswerText('{"ans')).toBe('')
    expect(partialAnswerText('{"answer": "Bonjour \\u00e9l')).toBe('Bonjour él')
    expect(partialAnswerText('{"answer":"ligne1\\nligne2 \\"citée\\"')).toBe('ligne1\nligne2 "citée"')
    expect(partialAnswerText('{"answer":"tronqué\\')).toBe('tronqué')
    expect(partialAnswerText('{"answer":"complet","sources":[0]}')).toBe('complet')
  })

  it('UNIT-SAAS-GEMINI-06: limite de débit par IP et présélection paramètres sur catalogue réel', () => {
    let now = 0
    const limiter = createRateLimiter(2, 1000, () => now)
    expect(limiter.allow('1.2.3.4')).toBe(true)
    expect(limiter.allow('1.2.3.4')).toBe(true)
    expect(limiter.allow('1.2.3.4')).toBe(false)
    expect(limiter.allow('5.6.7.8')).toBe(true)
    now = 1001
    expect(limiter.allow('1.2.3.4')).toBe(true)
    const settings = selectAiCandidates(SETTINGS_CATALOG.map(entry => ({
      title: entry.title, sourcePath: entry.group, href: '', content: entry.content, tab: entry.tab,
    })), 'activer la double authentification', 6)
    expect(settings[0]?.tab).toBe('security')
  })

  it('UNIT-SAAS-GEMINI-07: clé uniquement serveur, variable pipeline et workflows ci préparés sans github workflows', () => {
    const read = (path: string) => readFileSync(path, 'utf8')
    expect(read('nuxt.config.ts')).toContain("geminiApiKey: ''")
    expect(read('nuxt.config.ts')).not.toMatch(/public: \{[^}]*gemini/i)
    expect(read('server/utils/runtimeEnv.ts')).toContain("'NUXT_GEMINI_API_KEY'")
    expect(read('scripts/generate-runtime-env.mjs')).toContain("'NUXT_GEMINI_API_KEY'")
    expect(read('server/utils/saasConfig.ts')).toContain("pick('geminiApiKey', 'NUXT_GEMINI_API_KEY')")
    for (const env of ['staging', 'production'])
      expect(read(`ci/deploy-${env}.yml`)).toContain('NUXT_GEMINI_API_KEY: ${{ secrets.NUXT_GEMINI_API_KEY }}')
    // Aucun code client ne nomme la clé.
    for (const path of ['app/services/geminiSearch.ts', 'app/components/saas/HelpSupportPanel.vue',
      'app/components/saas/DashboardSettingsSearch.vue', 'app/pages/docs/[[...slug]].vue'])
      expect(read(path)).not.toContain('NUXT_GEMINI_API_KEY')
    expect(read('.env.example')).toContain('NUXT_GEMINI_API_KEY=\n')
    // Garde serveur : session requise, aucun appel Gemini déconnecté.
    const endpoint = read('server/api/ai/search.post.ts')
    expect(endpoint).toContain('await requireSession(event)')
    expect(endpoint.indexOf('await requireSession(event)'))
      .toBeLessThan(endpoint.indexOf('callGeminiSearch(options)'))
  })
})

describe('service client Gemini (serveur simulé)', () => {
  const donePayload = { engine: 'gemini', model: GEMINI_MODEL, answer: 'Réponse.', sources: [candidates[0]] }
  const sseResponse = (blocks: string[]) => new Response(sseStream(blocks), {
    status: 200, headers: { 'content-type': 'text/event-stream' },
  })

  it('UNIT-SAAS-GEMINI-08: client streaming progressif puis sources finales validées', async () => {
    const fetchFn = vi.fn(async () => sseResponse([
      'event: delta\ndata: {"text":"Rép"}\n\n',
      'event: delta\ndata: {"text":"onse."}\n\n',
      `event: done\ndata: ${JSON.stringify(donePayload)}\n\n`,
    ])) as unknown as typeof fetch
    const fragments: string[] = []
    const result = await searchWithGemini('help', 'question ?', undefined, t => fragments.push(t), fetchFn)
    expect(fragments).toEqual(['Rép', 'onse.'])
    expect(result.answer).toBe('Réponse.')
    expect(result.sources[0]?.title).toBe(candidates[0]!.title)
    expect(JSON.parse((fetchFn as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body).stream).toBe(true)
  })

  it('UNIT-SAAS-GEMINI-09: client repli réponse complète si streaming indisponible, erreur franche sans second appel', async () => {
    // Streaming en erreur illisible avant fragment -> repli complet.
    let calls = 0
    const fallbackFetch = vi.fn(async () => {
      calls += 1
      if (calls === 1) return sseResponse(['event: error\ndata: {"code":"invalid_response","message":"illisible"}\n\n'])
      return new Response(JSON.stringify(donePayload), { status: 200, headers: { 'content-type': 'application/json' } })
    }) as unknown as typeof fetch
    await expect(searchWithGemini('settings', 'thème ?', undefined, undefined, fallbackFetch))
      .resolves.toMatchObject({ answer: 'Réponse.' })
    expect(calls).toBe(2)
    // Clé absente côté serveur (503) : erreur franche, aucun repli.
    const notConfigured = vi.fn(async () => new Response(
      JSON.stringify({ statusMessage: 'Gemini non configuré', data: { code: 'not_configured' } }),
      { status: 503, headers: { 'content-type': 'application/json' } },
    )) as unknown as typeof fetch
    await expect(searchWithGemini('help', 'question ?', undefined, undefined, notConfigured))
      .rejects.toMatchObject({ code: 'not_configured' })
    expect(notConfigured).toHaveBeenCalledTimes(1)
    await expect(searchWithGeminiComplete('help', 'question ?', undefined, notConfigured))
      .rejects.toMatchObject({ code: 'not_configured' })
  })
})
