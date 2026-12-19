// Recherche IA Gemini (SPEC-85) : repli serveur, clé serveur
// uniquement (NUXT_GEMINI_API_KEY). Usages : RAG Aide/Support et
// recherche de paramètres (extraits présélectionnés ici, côté serveur,
// depuis les catalogues partagés — jamais fournis par le client),
// documentation et blocs (extraits du catalogue navigateur, validés et
// bornés ici). Streaming SSE relayé si demandé (événements delta/done/
// error), réponse JSON complète sinon ou en repli. Sans clé, erreur
// 503 explicite et repli mots-clés côté client. Le client n'appelle
// cet endpoint que si l'IA locale est indisponible et le toggle
// activé. Session requise côté serveur pour tous les usages
// (documentation incluse, précision Nicolas 2026-12-19 : aucun appel
// Gemini déconnecté). Limite de débit par IP (quota de la clé).
import { HELP_AI_ENTRIES } from '#shared/saas/helpAiKnowledge'
import { SETTINGS_CATALOG } from '#shared/saas/settingsCatalog'
import {
  isAiUseCase,
  selectAiCandidates,
  type AiCandidate,
  type AiUseCase,
} from '#shared/saas/aiSearch'
import {
  GEMINI_MODEL,
  GeminiError,
  callGeminiSearch,
  createRateLimiter,
  partialAnswerText,
  streamGeminiSearch,
} from '../../utils/gemini'
import { saasConfig } from '../../utils/saasConfig'
import { requireSession } from '../../utils/session'

const rateLimiter = createRateLimiter(20, 10 * 60_000)

function serverCandidates(useCase: AiUseCase, query: string): AiCandidate[] {
  if (useCase === 'help') {
    // SPEC-87 : corpus aide + catalogue réel des blocs + catalogue
    // réel de câblage, présélectionné côté serveur (jamais fourni
    // par le client) ; seule l'aide peut générer SVG/Mermaid.
    return selectAiCandidates(HELP_AI_ENTRIES, query, 8)
  }
  if (useCase === 'settings') {
    return selectAiCandidates(SETTINGS_CATALOG.map(entry => ({
      title: entry.title, sourcePath: entry.group, href: '',
      content: entry.content, tab: entry.tab,
    })), query, 6)
  }
  return []
}

/** Extraits documentation/blocs fournis par le navigateur : validés, bornés. */
function clientCandidates(value: unknown): AiCandidate[] | null {
  if (!Array.isArray(value) || value.length > 6) return null
  const candidates: AiCandidate[] = []
  for (const item of value) {
    const record = item as Record<string, unknown>
    const title = typeof record?.title === 'string' ? record.title.trim() : ''
    const sourcePath = typeof record?.sourcePath === 'string' ? record.sourcePath.trim() : ''
    const href = typeof record?.href === 'string' ? record.href.trim() : ''
    const excerpt = typeof record?.excerpt === 'string' ? record.excerpt.trim() : ''
    if (!title || title.length > 200) return null
    if (!/^docs\/[\w\-./]+\.md$/.test(sourcePath) || sourcePath.includes('..')) return null
    if (!href.startsWith('/docs/') || href.length > 300) return null
    if (!excerpt || excerpt.length > 1000) return null
    candidates.push({ title, sourcePath, href, excerpt })
  }
  return candidates
}

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  // Garde serveur : connecté uniquement, documentation incluse.
  await requireSession(event)
  const body = await readBody(event).catch(() => null) as Record<string, unknown> | null
  const useCase = body?.useCase
  const query = typeof body?.query === 'string' ? body.query.trim() : ''
  if (!isAiUseCase(useCase) || query.length < 2 || query.length > 500)
    throw createError({ statusCode: 400, statusMessage: 'Recherche IA invalide : usage ou question (2 à 500 caractères) incorrect.' })
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'inconnue'
  if (!rateLimiter.allow(ip))
    throw createError({ statusCode: 429, statusMessage: 'Trop de recherches IA : réessayez dans quelques minutes. La recherche par mots-clés reste disponible.' })

  let candidates: AiCandidate[]
  if (useCase === 'documentation' || useCase === 'blocks') {
    const provided = clientCandidates(body?.candidates)
    if (!provided)
      throw createError({ statusCode: 400, statusMessage: 'Extraits de documentation invalides.' })
    candidates = provided
  } else {
    candidates = serverCandidates(useCase, query)
  }
  if (!candidates.length)
    return { engine: 'none', model: GEMINI_MODEL, answer: '', sources: [], reason: 'no_context' }

  const apiKey = saasConfig(event).geminiApiKey
  const options = { apiKey, useCase, query, candidates }

  if (body?.stream === true) {
    setHeader(event, 'content-type', 'text/event-stream; charset=utf-8')
    setHeader(event, 'x-accel-buffering', 'no')
    const encoder = new TextEncoder()
    let sent = ''
    return new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (type: string, data: unknown) =>
          controller.enqueue(encoder.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`))
        try {
          const result = await streamGeminiSearch({
            ...options,
            onProgress(raw) {
              const text = partialAnswerText(raw)
              if (text.length > sent.length) {
                send('delta', { text: text.slice(sent.length) })
                sent = text
              }
            },
          })
          send('done', { engine: 'gemini', model: GEMINI_MODEL, answer: result.answer, sources: result.sources, ...(useCase === 'help' && result.artifacts ? { artifacts: result.artifacts } : {}) })
        } catch (error) {
          const code = error instanceof GeminiError ? error.code : 'upstream'
          send('error', { code, message: error instanceof Error ? error.message : 'Gemini indisponible.' })
        } finally {
          controller.close()
        }
      },
    })
  }

  try {
    const result = await callGeminiSearch(options)
    return { engine: 'gemini', model: GEMINI_MODEL, answer: result.answer, sources: result.sources, ...(useCase === 'help' && result.artifacts ? { artifacts: result.artifacts } : {}) }
  } catch (error) {
    if (error instanceof GeminiError) {
      throw createError({
        statusCode: error.code === 'not_configured' ? 503 : error.code === 'timeout' ? 504 : 502,
        statusMessage: error.message,
        data: { code: error.code },
      })
    }
    throw error
  }
})
