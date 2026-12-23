import { validAgentRequest } from '#shared/saas/blockAgent'
import { callGeminiAgent, createRateLimiter, GeminiError } from '../../utils/gemini'
import { saasConfig } from '../../utils/saasConfig'
import { requireSession } from '../../utils/session'

const limiter = createRateLimiter(20, 10 * 60_000)

export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  const session = await requireSession(event)
  const request: unknown = await readBody(event)
  if (!validAgentRequest(request)) throw createError({ statusCode: 400 })
  if (!limiter.allow(String(session.user.id))) throw createError({ statusCode: 429 })
  try {
    const raw = await callGeminiAgent(saasConfig(event).geminiApiKey, request)
    return { raw }
  } catch (error) {
    const code = error instanceof GeminiError ? error.code : 'upstream'
    throw createError({ statusCode: code === 'not_configured' ? 503 : code === 'timeout' ? 504 : 502 })
  }
})
