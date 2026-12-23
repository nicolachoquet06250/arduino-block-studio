// Appel Gemini côté serveur uniquement (SPEC-85, ADR-0042, demandes
// Nicolas 2026-12-19). API Interactions, comme testée par Nicolas en
// curl : POST https://generativelanguage.googleapis.com/v1beta/interactions
// en-tête x-goog-api-key, modèle gemini-3.5-flash-lite, champ input,
// réponse status completed + steps model_output. Streaming SSE
// (?alt=sse, stream:true, événements step.delta) relayé au client.
// Formats vérifiés sur la documentation officielle Google AI for
// Developers le 2026-12-19 (Getting started / Interactions API,
// page Models : « Gemini 3.5 Flash-Lite — Stable ») :
// https://ai.google.dev/gemini-api/docs/models
// La clé vient de NUXT_GEMINI_API_KEY, générée dans .env par le
// pipeline depuis le secret GitHub du même nom (staging/production) :
// jamais dans l'URL, jamais journalisée, jamais renvoyée au client.
// store:false : aucune interaction conservée côté Google.
import { agentInput, agentInstruction, type AgentRequest } from '#shared/saas/blockAgent'
import {
  buildAiMessages,
  parseAiAnswer,
  type AiCandidate,
  type AiSearchResult,
  type AiUseCase,
} from '#shared/saas/aiSearch'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_INTERACTIONS_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/interactions'
export const GEMINI_API_REVISION = '2026-05-20'

export type GeminiErrorCode = 'not_configured' | 'upstream' | 'timeout' | 'invalid_response'
export class GeminiError extends Error {
  constructor(public code: GeminiErrorCode, message: string) {
    super(message)
    this.name = 'GeminiError'
  }
}

export interface GeminiFetchResponse {
  ok: boolean
  status: number
  json: () => Promise<unknown>
  body?: ReadableStream<Uint8Array> | null
}
export type GeminiFetch = (url: string, init: {
  method: string
  headers: Record<string, string>
  body: string
  signal: AbortSignal
}) => Promise<GeminiFetchResponse>

/** Corps Interactions : system_instruction + input + JSON structuré. */
export function buildGeminiRequestBody(
  useCase: AiUseCase,
  query: string,
  candidates: readonly AiCandidate[],
  stream = false,
) {
  const { system, user } = buildAiMessages(useCase, query, candidates)
  return {
    model: GEMINI_MODEL,
    system_instruction: system,
    input: user,
    store: false,
    ...(stream ? { stream: true } : {}),
    // SPEC-87 : seule l'aide peut générer câblage/Mermaid (artefacts),
    // le câblage en artefact structuré rendu comme l'éditeur,
    // avec un budget de sortie adapté ; les autres usages restent
    // bridés à {answer, sources} texte, schéma sans artefacts.
    generation_config: { max_output_tokens: useCase === 'help' ? 4000 : 700 },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          sources: { type: 'array', items: { type: 'integer' } },
          ...(useCase === 'help' ? {
            artifacts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  kind: { type: 'string', enum: ['wiring', 'mermaid'] },
                  title: { type: 'string' },
                  devices: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        type: {
                          type: 'string',
                          enum: ['led', 'button', 'servo', 'buzzer', 'potentiometer', 'ultrasonic', 'matrix', 'lcd'],
                        },
                        label: { type: 'string' },
                        pins: {
                          type: 'object',
                          additionalProperties: { type: 'string' },
                        },
                      },
                      required: ['type', 'pins'],
                    },
                  },
                  code: { type: 'string' },
                },
                required: ['kind', 'title'],
              },
            },
          } : {}),
        },
        required: useCase === 'help' ? ['answer', 'sources', 'artifacts'] : ['answer', 'sources'],
      },
    },
  }
}

/** Texte final d'une interaction complète : steps model_output. */
export function extractInteractionText(payload: unknown): string {
  const status = (payload as { status?: unknown })?.status
  if (status !== undefined && status !== 'completed')
    throw new GeminiError('invalid_response', `Interaction Gemini non terminée (${String(status)}).`)
  const steps = (payload as { steps?: unknown })?.steps
  if (!Array.isArray(steps)) throw new GeminiError('invalid_response', 'Réponse Gemini sans steps.')
  const text = steps
    .filter(step => (step as { type?: unknown })?.type === 'model_output')
    .flatMap((step) => {
      const content = (step as { content?: unknown }).content
      return Array.isArray(content) ? content : []
    })
    .filter(part => (part as { type?: unknown })?.type === 'text')
    .map(part => (part as { text?: unknown }).text)
    .filter((value): value is string => typeof value === 'string')
    .join('')
  if (!text.trim()) throw new GeminiError('invalid_response', 'Réponse Gemini vide.')
  return text
}

/** Un événement SSE Interactions : texte du delta, ou null. */
export function interactionDeltaText(eventData: string): string | null {
  let parsed: unknown
  try { parsed = JSON.parse(eventData) } catch { return null }
  const record = parsed as { event_type?: unknown, delta?: { type?: unknown, text?: unknown } }
  if (record.event_type !== 'step.delta') return null
  if (record.delta?.type !== 'text' || typeof record.delta.text !== 'string') return null
  return record.delta.text
}

interface GeminiOptions {
  apiKey: string
  useCase: AiUseCase
  query: string
  candidates: readonly AiCandidate[]
  fetchFn?: GeminiFetch
  timeoutMs?: number
}

function postInteraction(options: GeminiOptions, stream: boolean) {
  if (!options.candidates.length) throw new GeminiError('invalid_response', 'Aucun extrait à fournir au modèle.')
  return sendInteraction(options, buildGeminiRequestBody(options.useCase, options.query, options.candidates, stream), stream)
}

export async function callGeminiAgent(apiKey: string, request: AgentRequest, fetchFn?: GeminiFetch) {
  const { response, timer } = await sendInteraction({ apiKey, fetchFn }, {
    model: GEMINI_MODEL, store: false, system_instruction: agentInstruction, input: agentInput(request),
    generation_config: { max_output_tokens: 2400 },
    response_format: {
      type: 'text', mime_type: 'application/json',
      schema: { type: 'object', properties: { answer: { type: 'string' }, sketch: { type: 'string' } }, required: ['answer', 'sketch'] },
    },
  }, false)
  try {
    return extractInteractionText(await response.json())
  } finally { clearTimeout(timer) }
}

async function sendInteraction(options: Pick<GeminiOptions, 'apiKey' | 'fetchFn' | 'timeoutMs'>, body: object, stream: boolean) {
  const apiKey = options.apiKey.trim()
  if (!apiKey) throw new GeminiError('not_configured', 'Gemini non configuré : NUXT_GEMINI_API_KEY absent.')
  const fetchFn = options.fetchFn ?? (globalThis.fetch as unknown as GeminiFetch)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000)
  try {
    const response = await fetchFn(
      stream ? `${GEMINI_INTERACTIONS_ENDPOINT}?alt=sse` : GEMINI_INTERACTIONS_ENDPOINT,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-goog-api-key': apiKey,
          'Api-Revision': GEMINI_API_REVISION,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    )
    if (!response.ok) throw new GeminiError('upstream', `Gemini a répondu ${response.status}.`)
    return { response, controller, timer }
  } catch (error) {
    clearTimeout(timer)
    if (error instanceof GeminiError) throw error
    if (controller.signal.aborted) throw new GeminiError('timeout', 'Gemini n’a pas répondu à temps.')
    throw new GeminiError('upstream', `Gemini injoignable : ${error instanceof Error ? error.name : 'erreur réseau'}.`)
  }
}

function parseResult(raw: string, candidates: readonly AiCandidate[], useCase: AiUseCase, query = ''): AiSearchResult {
  try {
    return parseAiAnswer(raw, candidates, useCase, query)
  } catch {
    throw new GeminiError('invalid_response', 'Réponse Gemini illisible.')
  }
}

/** Réponse complète (non streamée) : repli du streaming. */
export async function callGeminiSearch(options: GeminiOptions): Promise<AiSearchResult> {
  const { response, timer } = await postInteraction(options, false)
  try {
    let payload: unknown
    try { payload = await response.json() }
    catch { throw new GeminiError('invalid_response', 'Réponse Gemini illisible.') }
    return parseResult(extractInteractionText(payload), options.candidates, options.useCase, options.query)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Réponse streamée : onProgress reçoit le texte JSON brut accumulé au
 * fil des step.delta (l'extraction progressive du champ answer est
 * faite par l'appelant), le résultat final validé est renvoyé.
 * Aucune erreur ne contient la clé ni le corps amont.
 */
export async function streamGeminiSearch(
  options: GeminiOptions & { onProgress?: (rawAccumulated: string) => void },
): Promise<AiSearchResult> {
  const { response, controller, timer } = await postInteraction(options, true)
  try {
    if (!response.body) throw new GeminiError('invalid_response', 'Streaming Gemini indisponible.')
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let raw = ''
    const consume = (chunk: string) => {
      buffer += chunk
      let boundary = buffer.indexOf('\n\n')
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)
        for (const line of block.split('\n')) {
          if (!line.startsWith('data:')) continue
          const text = interactionDeltaText(line.slice(5).trim())
          if (text) {
            raw += text
            options.onProgress?.(raw)
          }
        }
        boundary = buffer.indexOf('\n\n')
      }
    }
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      consume(decoder.decode(value, { stream: true }))
    }
    consume(decoder.decode())
    if (buffer.trim()) consume('\n\n')
    if (!raw.trim()) throw new GeminiError('invalid_response', 'Streaming Gemini sans texte.')
    return parseResult(raw, options.candidates, options.useCase, options.query)
  } catch (error) {
    if (error instanceof GeminiError) throw error
    if (controller.signal.aborted) throw new GeminiError('timeout', 'Gemini n’a pas répondu à temps.')
    throw new GeminiError('upstream', `Streaming Gemini interrompu : ${error instanceof Error ? error.name : 'erreur réseau'}.`)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Extraction progressive du champ "answer" d'un JSON partiel streamé :
 * décode les échappements au fil de l'eau, s'arrête proprement sur une
 * séquence incomplète. Sert à afficher la réponse pendant le streaming
 * sans jamais montrer le JSON brut.
 */
export function partialAnswerText(rawJson: string): string {
  const start = rawJson.match(/"answer"\s*:\s*"/)
  if (!start || start.index === undefined) return ''
  let index = start.index + start[0].length
  let out = ''
  while (index < rawJson.length) {
    const char = rawJson[index]!
    if (char === '"') break
    if (char === '\\') {
      const next = rawJson[index + 1]
      if (next === undefined) break
      if (next === 'u') {
        const hex = rawJson.slice(index + 2, index + 6)
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) break
        out += String.fromCharCode(Number.parseInt(hex, 16))
        index += 6
        continue
      }
      const escapes: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', '"': '"', '\\': '\\', '/': '/' }
      out += escapes[next] ?? next
      index += 2
      continue
    }
    out += char
    index += 1
  }
  return out
}

/**
 * Limite de débit en mémoire par clé (IP) : protège le quota/coût de la
 * clé Gemini sur un endpoint public. Honnête limite : par instance de
 * serveur, remis à zéro au redémarrage (voir SPEC-85).
 */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>()
  return {
    allow(key: string): boolean {
      const at = now()
      const recent = (hits.get(key) ?? []).filter(time => at - time < windowMs)
      if (recent.length >= limit) {
        hits.set(key, recent)
        return false
      }
      recent.push(at)
      hits.set(key, recent)
      if (hits.size > 10_000) {
        for (const [candidate, times] of hits)
          if (!times.some(time => at - time < windowMs)) hits.delete(candidate)
      }
      return true
    },
  }
}
