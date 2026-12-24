// Service client de la recherche Gemini (SPEC-85) : appelle notre
// serveur (/api/ai/search), jamais Google directement — la clé reste
// côté serveur. Streaming SSE progressif quand le navigateur sait lire
// un flux ; repli automatique sur la réponse JSON complète si le
// streaming est indisponible ou échoue avant le premier fragment.
import { ensureWiringArtifacts, parseAiArtifacts, type AiCandidate, type AiSearchResult, type AiUseCase } from '#shared/saas/aiSearch'

export interface GeminiSearchResult extends AiSearchResult {
  engine: 'gemini' | 'none'
  model: string
  reason?: string
}

export class GeminiSearchError extends Error {
  constructor(public code: string, message: string) {
    super(message)
    this.name = 'GeminiSearchError'
  }
}

type FetchFn = typeof fetch

function validateResult(payload: unknown, useCase: AiUseCase, query = ''): GeminiSearchResult {
  const record = payload as Record<string, unknown>
  if (!record || typeof record.answer !== 'string' || !Array.isArray(record.sources))
    throw new GeminiSearchError('invalid_response', 'Réponse du serveur illisible.')
  const sources = record.sources.filter((source): source is AiCandidate => {
    const candidate = source as Record<string, unknown>
    return !!candidate && typeof candidate.title === 'string'
      && typeof candidate.sourcePath === 'string' && typeof candidate.href === 'string'
  })
  const result: GeminiSearchResult = {
    engine: record.engine === 'none' ? 'none' : 'gemini',
    model: typeof record.model === 'string' ? record.model : '',
    answer: record.answer,
    sources,
    reason: typeof record.reason === 'string' ? record.reason : undefined,
  }
  // SPEC-87 : artefacts SVG/Mermaid uniquement dans l'aide ; pour
  // paramètres/documentation/blocs, tout artefact du serveur est
  // ignoré côté client aussi (rôle bridé, défense en profondeur).
  if (useCase === 'help') {
    const artifacts = parseAiArtifacts(record.artifacts)
    if (artifacts.length) result.artifacts = artifacts
    // Demande de câblage : artefact garanti même si le serveur ou
    // le modèle n'a renvoyé que des liens vers l'éditeur.
    if (query && result.engine === 'gemini') ensureWiringArtifacts(result, query, sources)
  }
  return result
}

async function postSearch(fetchFn: FetchFn, body: Record<string, unknown>): Promise<Response> {
  let response: Response
  try {
    response = await fetchFn('/api/ai/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new GeminiSearchError('network', 'Serveur de recherche IA injoignable.')
  }
  if (!response.ok) {
    let message = `Recherche Gemini impossible (HTTP ${response.status}).`
    let code = 'upstream'
    try {
      const payload = await response.json() as { statusMessage?: string, data?: { code?: string } }
      if (payload.statusMessage) message = payload.statusMessage
      if (payload.data?.code) code = payload.data.code
    } catch { /* message générique conservé */ }
    throw new GeminiSearchError(code, message)
  }
  return response
}

/** Réponse complète, sans streaming. */
export async function searchWithGeminiComplete(
  useCase: AiUseCase,
  query: string,
  candidates?: readonly AiCandidate[],
  fetchFn: FetchFn = fetch,
): Promise<GeminiSearchResult> {
  const response = await postSearch(fetchFn, { useCase, query, candidates, stream: false })
  return validateResult(await response.json().catch(() => null), useCase, query)
}

/**
 * Réponse progressive : onDelta reçoit chaque fragment de texte dès
 * qu'il arrive. Échec avant tout fragment = repli réponse complète ;
 * échec après fragments = erreur (le texte partiel reste affiché par
 * l'appelant, jamais présenté comme complet).
 */
export async function searchWithGemini(
  useCase: AiUseCase,
  query: string,
  candidates?: readonly AiCandidate[],
  onDelta?: (text: string) => void,
  fetchFn: FetchFn = fetch,
): Promise<GeminiSearchResult> {
  let response: Response
  try {
    response = await postSearch(fetchFn, { useCase, query, candidates, stream: true })
  } catch (error) {
    // Erreur franche du serveur (clé absente, limite…) : pas de second
    // appel qui échouerait pareil, sauf panne réseau transitoire.
    if (error instanceof GeminiSearchError && error.code !== 'network') throw error
    return searchWithGeminiComplete(useCase, query, candidates, fetchFn)
  }
  const contentType = response.headers.get('content-type') || ''
  if (!response.body || !contentType.includes('text/event-stream'))
    return validateResult(await response.json().catch(() => null), useCase, query)

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let receivedDelta = false
  let final: GeminiSearchResult | null = null
  let failure: GeminiSearchError | null = null as GeminiSearchError | null
  const consume = (chunk: string) => {
    buffer += chunk
    let boundary = buffer.indexOf('\n\n')
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      let type = ''
      let data = ''
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) type = line.slice(6).trim()
        if (line.startsWith('data:')) data += line.slice(5).trim()
      }
      if (data) {
        let parsed: Record<string, unknown> | null = null
        try { parsed = JSON.parse(data) } catch { parsed = null }
        if (type === 'delta' && typeof parsed?.text === 'string' && parsed.text) {
          receivedDelta = true
          onDelta?.(parsed.text)
        } else if (type === 'done' && parsed) {
          final = validateResult(parsed, useCase, query)
        } else if (type === 'error') {
          failure = new GeminiSearchError(
            typeof parsed?.code === 'string' ? parsed.code : 'upstream',
            typeof parsed?.message === 'string' ? parsed.message : 'Gemini indisponible.',
          )
        }
      }
      boundary = buffer.indexOf('\n\n')
    }
  }
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      consume(decoder.decode(value, { stream: true }))
    }
    consume(decoder.decode())
    if (buffer.trim()) consume('\n\n')
  } catch {
    if (!receivedDelta) return searchWithGeminiComplete(useCase, query, candidates, fetchFn)
    throw new GeminiSearchError('stream_interrupted', 'Streaming interrompu : réponse partielle.')
  }
  if (final) return final
  if (failure) {
    if (!receivedDelta && failure.code === 'invalid_response')
      return searchWithGeminiComplete(useCase, query, candidates, fetchFn)
    throw failure
  }
  if (!receivedDelta) return searchWithGeminiComplete(useCase, query, candidates, fetchFn)
  throw new GeminiSearchError('stream_interrupted', 'Streaming interrompu : réponse partielle.')
}
