import { afterEach, expect, it, vi } from 'vitest'
import { createExample } from '#shared/data/examples'
import { validAgentRequest, type AgentRequest } from '#shared/saas/blockAgent'
import { appendProposal, parseProposal, runBlockAgent } from '~/services/blockAgent'
import { validateBlocks } from '~/services/projects'
import { callGeminiAgent } from '../../server/utils/gemini'

const request: AgentRequest = { turns: [{ role: 'user', text: 'Allume D9' }], sketch: '', correction: '' }
const raw = JSON.stringify({ answer: 'LED sur D9', sketch: 'void setup(){pinMode(9,OUTPUT);} void loop(){digitalWrite(9,HIGH);}' })
afterEach(() => vi.unstubAllGlobals())

it('UNIT-AGENT-01: validation et insertion sans modifier le programme initial', () => {
  const initial = createExample('blink')
  const result = parseProposal(raw)
  expect(result.count).toBe(4)
  const next = appendProposal(initial, result.blocks)!
  expect(validateBlocks(next)).toBe(true)
  expect(initial[0]?.children).toHaveLength(1)
  expect(next[0]?.children).toHaveLength(2)
  expect(next[1]?.children.at(-1)?.fields.pin).toBe(9)
  expect(() => parseProposal(JSON.stringify({ answer: 'a', sketch: 'void setup(){} void loop(){inconnu();}' }))).toThrow()
  expect(() => parseProposal('invalide')).toThrow()
  expect(validAgentRequest({ ...request, turns: [] })).toBe(false)
  expect(validAgentRequest({ ...request, sketch: 'a'.repeat(6001) })).toBe(false)
})

it('UNIT-AGENT-02: correction locale puis repli Gemini autorisé sans téléchargement', async () => {
  const prompt = vi.fn().mockResolvedValueOnce('invalide').mockResolvedValue(raw)
  const destroy = vi.fn()
  const create = vi.fn(async () => ({ prompt, destroy }))
  const availability = vi.fn(async () => 'available')
  const fetch = vi.fn(async () => Response.json({ raw }))
  vi.stubGlobal('LanguageModel', { availability, create })
  vi.stubGlobal('fetch', fetch)
  const run = (cloud: boolean) => runBlockAgent(request, cloud, new AbortController().signal, vi.fn())
  expect((await run(true)).engine).toBe('IA locale')
  expect(prompt).toHaveBeenCalledTimes(2)
  expect(destroy).toHaveBeenCalledOnce()
  availability.mockResolvedValue('downloading')
  await expect(run(false)).rejects.toThrow('téléchargement')
  expect(fetch).not.toHaveBeenCalled()
  expect((await run(true)).engine).toBe('Gemini')
  expect(fetch).toHaveBeenCalledOnce()
  expect(create).toHaveBeenCalledOnce()
})

it('UNIT-AGENT-03: session Gemini structurée et sans stockage', async () => {
  await expect(callGeminiAgent('', request)).rejects.toThrow('non configuré')
  const result = await callGeminiAgent('test', request, async (_url, init) => {
    const body = JSON.parse(init.body)
    expect(body.store).toBe(false)
    expect(body.response_format.schema.required).toEqual(['answer', 'sketch'])
    expect(JSON.parse(body.input).conversation).toEqual(request.turns)
    return Response.json({ steps: [{ type: 'model_output', content: [{ type: 'text', text: raw }] }] })
  })
  expect(result).toBe(raw)
})

it('UNIT-AGENT-04: annulation pendant la création sans fuite vers Gemini', async () => {
  const controller = new AbortController()
  const destroy = vi.fn()
  let finish!: () => void
  const create = vi.fn(() => new Promise(resolve => {
    finish = () => resolve({ destroy })
  }))
  vi.stubGlobal('LanguageModel', { availability: async () => 'available', create })
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  const pending = runBlockAgent(request, true, controller.signal, vi.fn())
  await vi.waitFor(() => expect(create).toHaveBeenCalledOnce())
  controller.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  finish()
  await vi.waitFor(() => expect(destroy).toHaveBeenCalledOnce())
  expect(fetch).not.toHaveBeenCalled()
})
