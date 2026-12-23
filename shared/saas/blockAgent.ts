export interface AgentTurn { role: 'user' | 'assistant', text: string }
export interface AgentRequest {
  turns: AgentTurn[]
  sketch: string
  correction: string
}

export function validAgentRequest(value: unknown): value is AgentRequest {
  const request = value as Partial<AgentRequest> | null
  return Array.isArray(request?.turns) && request.turns.length > 0 && request.turns.length <= 7
    && request.turns.at(-1)?.role === 'user'
    && request.turns.every(turn => (turn?.role === 'user' || turn?.role === 'assistant')
      && typeof turn.text === 'string' && !!turn.text.trim() && turn.text.length <= 1000)
    && typeof request.sketch === 'string' && request.sketch.length <= 6000
    && typeof request.correction === 'string' && request.correction.length <= 300
}

export const agentInstruction = `Tu aides à créer des blocs Arduino Uno dans ArduinoBlock Studio.
Réponds uniquement en JSON {"answer":"explication courte en français","sketch":"programme Arduino complet"}.
L'éditeur convertit sketch en blocs. Si une précision est indispensable ou si on te pose une question, renvoie sketch vide et réponds dans answer.
Applique la dernière demande au programme proposé, en tenant compte des échanges précédents.
Pour créer des blocs, fournis toujours void setup() et void loop(), sans Markdown. Utilise des instructions Arduino simples et des numéros de broches explicites.
Privilégie pinMode, digitalWrite, digitalRead, analogWrite, analogRead, delay, Serial, if/else et for. Évite les bibliothèques externes, macros et pointeurs.
Si une correction est demandée, simplifie le programme pour résoudre le problème indiqué. Ne prétends jamais avoir modifié la carte ou exécuté le programme.`

export function agentInput(request: AgentRequest) {
  return JSON.stringify({ conversation: request.turns, sketch: request.sketch, correction: request.correction })
}
