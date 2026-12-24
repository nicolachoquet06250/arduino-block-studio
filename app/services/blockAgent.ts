import { agentInput, agentInstruction, validAgentRequest, type AgentRequest } from '#shared/saas/blockAgent'
import { blockDefinitions } from '#shared/data/blocks'
import type { Block } from '#shared/types/blocks'
import { FRENCH_TEXT, checkLocalAiState, languageModelApi } from './localAiSearch'
import { parseIno } from './inoImport'
import { validateBlocks } from './projects'
import { analyzePinResources } from './pinDiagnostics'
import { generateArduinoCode } from './arduinoCode'
import { createWiringDevice } from './wiringEditor'
import { validateProjectWiring } from './wiringValidation'
import { activeProgram } from './activeProgram'

export function parseProposal(raw: string) {
  if (typeof raw !== 'string' || raw.length > 12000) throw new Error('Réponse trop longue ou absente.')
  const data = JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
  if (typeof data?.answer !== 'string' || !data.answer.trim() || data.answer.length > 1000
    || typeof data.sketch !== 'string' || data.sketch.length > 6000) throw new Error('Format JSON incorrect.')
  const answer: string = data.answer.trim()
  const sketch: string = data.sketch.trim()
  if (!sketch) return { answer, sketch, blocks: [] as Block[], count: 0 }
  const result = parseIno(sketch)
  // L’importateur conserve aussi les GPIO Uno absents des raccourcis de la palette.
  const warning = result.warnings.find(w => !/^Broche (?:[0-9]|1[0-3]) hors des options proposées pour /.test(w.message))
  const issue = result.error || result.untranslated[0]?.reason || warning?.message
  if (issue) throw new Error(issue)
  const blocks = result.blocks
  if (!validateBlocks(blocks) || result.translatedCount > 120
    || !['setup', 'loop'].every(key => blocks.filter(b => b.key === key).length === 1)
    || !blocks.some(b => b.children.length))
    throw new Error('Programme incomplet ou trop complexe. Fournis setup et loop avec des instructions simples.')
  const conflict = analyzePinResources(blocks).find(d => d.severity === 'error')
  if (conflict) throw new Error(conflict.message)
  return { answer, sketch, blocks, count: result.translatedCount }
}

// Ajout sans remplacer le programme. Seuls les enfants directs changent de parent.
export function appendProposal(current: Block[], proposal: Block[]): Block[] | null {
  if (!current.length || !proposal.length || proposal.some(b => b.key !== 'setup' && b.key !== 'loop')) return null
  const next = [...current]
  for (const root of proposal) {
    const matches = next.filter(b => b.key === root.key)
    if (matches.length > 1 || matches[0]?.disabled) return null
    const target = matches[0]
    if (!target) next.push(root)
    else next[next.indexOf(target)] = {
      ...target, children: [...target.children, ...root.children.map(child => ({ ...child, parentId: target.id }))],
    }
  }
  return validateBlocks(next) && !analyzePinResources(activeProgram(next)).some(d => d.severity === 'error') ? next : null
}

async function remote(request: AgentRequest, signal: AbortSignal): Promise<string> {
  const response = await fetch('/api/ai/blocks', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request), signal,
  })
  if (!response.ok) {
    if (response.status === 429) throw new Error('Limite de demandes atteinte. Réessaie dans quelques minutes.')
    if (response.status === 401) throw new Error('Reconnecte-toi pour utiliser Gemini.')
    if (response.status === 503) throw new Error('Gemini n’est pas configuré sur le serveur.')
    throw new Error('Gemini est indisponible. Réessaie dans un instant.')
  }
  return (await response.json()).raw
}

// Certains navigateurs ne rejettent pas create() quand le signal expire.
function bounded<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason)
    signal.addEventListener('abort', abort, { once: true })
    pending.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort))
  })
}

function operations(blocks: Block[]): Block['key'][] {
  return blocks.flatMap(block => [block.key, ...operations(block.children)])
}

// Le code de l’éditeur et la proposition non appliquée ont des rôles distincts.
function projectChecks(request: AgentRequest) {
  const devices = request.wiring.map(({ type, pins }, i) => ({ ...createWiringDevice(type, String(i), i), pins }))
  const program = request.sketch ? parseIno(request.sketch) : undefined
  const draft = request.draft ? parseIno(request.draft) : undefined
  const previous = [program, draft].flatMap(parsed =>
    parsed && !parsed.error && !parsed.untranslated.length ? [generateArduinoCode(parsed.blocks)] : [])
  const original = new Set(operations(program?.blocks ?? []))
  const lastMessage = request.turns.at(-1)!.text.toUpperCase()
  return (blocks: Block[], retry: boolean) => {
    if (!blocks.length) return []
    if (previous.includes(generateArduinoCode(blocks))) {
      throw new Error('Ces blocs sont identiques au programme ou au brouillon. Applique la dernière demande ou pose une question sans sketch.')
    }
    const issues = validateProjectWiring(blocks, devices).filter(issue => issue.requiredPin)
    const mismatch = issues.find(issue =>
      issue.deviceIds.length && !new RegExp('\\b' + issue.requiredPin + '\\b').test(lastMessage))
    if (mismatch) throw new Error(mismatch.message)
    const warnings = new Set(issues.map(issue => issue.message))
    const proposed = new Set(operations(blocks))
    const removed = [...original].filter(key => !proposed.has(key)).map(key => blockDefinitions[key].title)
    if (removed.length) {
      warnings.add('Cette proposition retire des blocs du programme actuel (' + removed.join(', ') + ').')
    }
    if (!retry && (removed.length || (devices.length && issues.some(i => !i.deviceIds.length)))) {
      throw new Error('Conserve les blocs et composants sauf demande contraire. ' + [...warnings].join(' '))
    }
    return [...warnings]
  }
}

export async function runBlockAgent(request: AgentRequest, allowGemini: boolean, signal: AbortSignal,
  report: (step: string) => void) {
  if (!validAgentRequest(request)) throw new Error('Contexte trop long. Démarre une nouvelle conversation.')
  const api = languageModelApi()
  report('Vérification du modèle local…')
  const probe = AbortSignal.any([signal, AbortSignal.timeout(2500)])
  const state = await bounded(checkLocalAiState(api), probe).catch(() => 'timeout')
  signal.throwIfAborted()
  const check = projectChecks(request)
  async function generate(engine: 'IA locale' | 'Gemini', ask: (input: AgentRequest) => Promise<string>) {
    let input = request
    for (let attempt = 0; attempt < 2; attempt++) {
      report(engine + (attempt ? ' · Correction des blocs…' : ' · Création des blocs…'))
      const raw = await ask(input)
      signal.throwIfAborted()
      try {
        const result = parseProposal(raw)
        return { ...result, engine, warnings: check(result.blocks, attempt > 0) }
      } catch (error) {
        const correction = error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'JSON invalide.'
        input = { ...request, correction: correction.slice(0, 300) }
      }
    }
    throw new Error(input.correction)
  }

  if (state === 'available' && api) {
    const localSignal = AbortSignal.any([signal, AbortSignal.timeout(45000)])
    try {
      const pending = api.create({ ...FRENCH_TEXT, signal: localSignal })
      const session = await bounded(pending, localSignal).catch(error => {
        void pending.then(late => late.destroy()).catch(() => {})
        throw error
      })
      try {
        // La session locale conserve la demande et les fiches du premier tour.
        return await generate('IA locale', input => {
          const message = input === request ? agentInstruction + '\n' + agentInput(input)
            : 'Corrige ta dernière proposition en JSON avec le même montage.\n' + JSON.stringify({ correction: input.correction })
          return bounded(session.prompt(message, { signal: localSignal }), localSignal)
        })
      } finally { session.destroy() }
    } catch (error) {
      signal.throwIfAborted()
      if (!allowGemini && error instanceof Error && error.name === 'Error') throw error
      if (!allowGemini) throw new Error('Le modèle local n’a pas produit de réponse exploitable. Simplifie la demande ou réessaie.')
    }
  }
  if (!allowGemini) throw new Error(state === 'downloading'
    ? 'Le modèle local est en cours de téléchargement.'
    : 'Le modèle local n’est pas prêt dans ce navigateur.')
  return generate('Gemini', input => remote(input, AbortSignal.any([signal, AbortSignal.timeout(65000)])))
}
