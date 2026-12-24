import { afterEach, expect, it, vi } from 'vitest'
import { createExample } from '#shared/data/examples'
import { validAgentRequest, type AgentRequest } from '#shared/saas/blockAgent'
import { appendProposal, parseProposal, runBlockAgent } from '~/services/blockAgent'
import { validateBlocks } from '~/services/projects'
import { callGeminiAgent } from '../../server/utils/gemini'

const request: AgentRequest = { turns: [{ role: 'user', text: 'Allume D9' }], sketch: '', draft: '', wiring: [], correction: '' }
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
  expect(validAgentRequest({ ...request, sketch: 'a'.repeat(24001) })).toBe(false)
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
  const project: AgentRequest = {
    ...request, sketch: 'void setup(){} void loop(){delay(350);}', draft: JSON.parse(raw).sketch,
    wiring: [
      { type: 'led', pins: { SIG: 'D9', GND: 'GND' } },
      { type: 'ultrasonic', pins: { TRIG: 'D3', ECHO: 'D5', GND: 'GND', '5V': '5V' } },
    ],
  }
  expect(validAgentRequest(project)).toBe(true)
  const result = await callGeminiAgent('test', project, async (_url, init) => {
    const body = JSON.parse(init.body)
    expect(body.store).toBe(false)
    expect(body.response_format.schema.required).toEqual(['answer', 'sketch'])
    expect(JSON.parse(body.input)).toMatchObject({
      conversation: request.turns, sketch: project.sketch, draft: project.draft, wiring: project.wiring,
    })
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

it('UNIT-AGENT-05: contexte de câblage et correction des propositions répétées', async () => {
  const local = vi.fn(async (input: string) => {
    const data = JSON.parse(input.slice(input.lastIndexOf('\n') + 1))
    expect(data.catalogue.some(([type]: string[]) => type === 'servo')).toBe(true)
    expect(data.blocs).toContain('buzzer')
    const pin = data.wiring[0].pins.SIG
    if (!data.correction) return raw
    expect(data.correction).toContain(pin)
    return JSON.stringify({ answer: pin, sketch: 'void setup(){} void loop(){digitalWrite(' + pin.slice(1) + ',HIGH);}' })
  })
  vi.stubGlobal('LanguageModel', {
    availability: async () => 'available', create: async () => ({ prompt: local, destroy() {} }),
  })
  const run = (input: AgentRequest) => runBlockAgent(input, false, new AbortController().signal, vi.fn())
  for (const pin of ['D4', 'D7']) {
    const input: AgentRequest = {
      ...request, turns: [{ role: 'user', text: 'Allume ma LED' }],
      wiring: [{ type: 'led', pins: { SIG: pin, GND: 'GND' } }],
    }
    expect((await run(input)).blocks[1]?.children[0]?.fields.pin).toBe(Number(pin.slice(1)))
    expect(validAgentRequest({ ...input, wiring: [{ type: 'led', pins: { SIG: 'D55', GND: 'GND' } }] })).toBe(false)
  }
  expect(local).toHaveBeenCalledTimes(4)
  local.mockResolvedValue(raw)
  await expect(run({ ...request, draft: JSON.parse(raw).sketch })).rejects.toThrow('identiques')
  await expect(run({ ...request, sketch: JSON.parse(raw).sketch })).rejects.toThrow('identiques')
  const result = await run({ ...request, sketch: 'void setup(){} void loop(){delay(200);}' })
  expect(result.warnings.join(' ')).toContain('retire des blocs')
})
