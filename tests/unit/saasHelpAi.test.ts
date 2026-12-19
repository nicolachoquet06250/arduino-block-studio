import { describe, expect, it, vi } from 'vitest'
import { buildAiMessages, detectWiringIntent, parseAiAnswer, selectAiCandidates } from '#shared/saas/aiSearch'
import { HELP_AI_ENTRIES, HELP_BLOCK_ENTRIES, HELP_WIRING_ENTRIES } from '#shared/saas/helpAiKnowledge'
import { blockDefinitions } from '#shared/data/blocks'
import { wiringCatalog } from '#shared/data/wiringCatalog'
import { renderHelpWiringSvg, sanitizeHelpSvg } from '~/services/helpAiArtifacts'
import { renderWiringDiagramSvg, WIRING_BOARD, WIRING_CANVAS, WIRING_DEVICE_BOX } from '#shared/data/wiringVisual'
import { searchWithGeminiComplete } from '~/services/geminiSearch'
import { searchWithLocalAi } from '~/services/localAiSearch'
import { buildGeminiRequestBody } from '../../server/utils/gemini'

// SPEC-87 : génération SVG/Mermaid et réponses blocs/documentation
// uniquement dans la recherche Aide / Support ; paramètres,
// documentation et blocs cantonnés à leur rôle bridé (Nicolas
// 2026-12-19). Modèles simulés, aucune vraie clé ni vrai modèle.
const LED_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160">'
  + '<rect x="20" y="40" width="120" height="80" fill="#0f766e"/>'
  + '<text x="80" y="85" text-anchor="middle" fill="#ffffff">Arduino Uno</text>'
  + '<line x1="140" y1="60" x2="240" y2="60" stroke="#dc2626" stroke-width="3"/>'
  + '<text x="190" y="50" text-anchor="middle">D13</text>'
  + '<circle cx="260" cy="60" r="14" fill="#facc15"/>'
  + '<text x="260" y="95" text-anchor="middle">LED + 220 Ω</text>'
  + '<line x1="260" y1="74" x2="260" y2="120" stroke="#111827" stroke-width="3"/>'
  + '<text x="260" y="140" text-anchor="middle">GND</text></svg>'
const LED_WIRING = [{ type: 'led', label: 'LED + résistance 220 Ω', pins: { SIG: 'D13', GND: 'GND' } }]
const MERMAID = 'flowchart TD\n  A["Initialisation (Setup)"] --> B["Boucle Infinie (Loop)"]\n  B --> C{"Si (if)"}'

describe('corpus IA Aide / Support (SPEC-87)', () => {
  it('UNIT-SAAS-AIDE-01: corpus fondé sur les catalogues réels, variable et câblage LED présélectionnés', () => {
    // Un extrait par bloc réel et par composant de câblage réel.
    expect(HELP_BLOCK_ENTRIES).toHaveLength(Object.keys(blockDefinitions).length)
    expect(HELP_WIRING_ENTRIES).toHaveLength(wiringCatalog.length)
    const variable = selectAiCandidates(HELP_AI_ENTRIES,
      'quel bloc utiliser pour déclarer une variable ?', 8)
    expect(variable[0]?.title).toBe('Bloc « Variable »')
    expect(variable[0]?.sourcePath).toContain('Variables & mémoire')
    expect(variable[0]?.excerpt).toContain('mode')
    expect(variable[0]?.excerpt).toContain('init')
    expect(variable[0]?.excerpt).toContain('dataType')
    const led = selectAiCandidates(HELP_AI_ENTRIES,
      'exemple de câblage en SVG pour brancher une LED', 8)
    expect(led[0]?.title).toContain('LED + résistance 220 Ω')
    expect(led[0]?.excerpt).toContain('SIG')
    expect(led[0]?.excerpt).toContain('D13')
    expect(led[0]?.excerpt).toContain('GND')
    const diagram = selectAiCandidates(HELP_AI_ENTRIES,
      'diagramme mermaid du programme', 8)
    expect(diagram.map(candidate => candidate.title))
      .toContain('Exemples de câblage et diagrammes Mermaid dans l’aide')
  })

  it('UNIT-SAAS-AIDE-02: prompt aide seul autorise SVG/Mermaid/blocs, autres usages bridés explicites', () => {
    const candidates = selectAiCandidates(HELP_AI_ENTRIES, 'déclarer une variable', 4)
    const help = buildAiMessages('help', 'déclarer une variable ?', candidates)
    expect(help.system).toContain('exemple de câblage, un schéma, un branchement ou un montage (avec ou sans le mot SVG')
    expect(help.system).toContain('Ne dessine jamais de SVG libre')
    expect(help.system).toContain('"kind":"wiring"')
    expect(help.system).toContain('visuel exact de l’éditeur de câblage')
    expect(help.system).toContain('diagramme Mermaid')
    expect(help.system).toContain('déclarer une variable')
    expect(help.system).toContain('"artifacts"')
    expect(help.system).toContain('jamais de broche inventée')
    for (const useCase of ['settings', 'documentation', 'blocks'] as const) {
      const system = buildAiMessages(useCase, 'génère un SVG', candidates).system
      expect(system).toContain('Rôle bridé')
      expect(system).toContain('ne génère jamais de SVG ni de diagramme Mermaid')
      expect(system).not.toContain('"artifacts"')
    }
    expect(buildAiMessages('settings', 'q', candidates).system).toContain('réglage')
    expect(buildAiMessages('documentation', 'q', candidates).system).toContain('extraits de documentation')
    expect(buildAiMessages('blocks', 'q', candidates).system).toContain('fiches de blocs')
  })

  it('UNIT-SAAS-AIDE-03: artefacts acceptés pour help, ignorés pour settings/documentation/blocks et par défaut', () => {
    const candidates = selectAiCandidates(HELP_AI_ENTRIES, 'câblage LED', 4)
    const raw = JSON.stringify({
      answer: 'Voici le câblage.',
      sources: [0],
      artifacts: [
        { kind: 'wiring', title: 'LED sur D13', devices: LED_WIRING },
        { kind: 'mermaid', title: 'Programme', code: MERMAID },
        { kind: 'wiring', title: 'Troisième ignoré', devices: LED_WIRING },
      ],
    })
    const help = parseAiAnswer(raw, candidates, 'help')
    expect(help.artifacts).toHaveLength(2)
    expect(help.artifacts?.[0]).toMatchObject({ kind: 'wiring', title: 'LED sur D13', devices: LED_WIRING })
    expect(help.artifacts?.[1]).toMatchObject({ kind: 'mermaid', code: MERMAID })
    for (const useCase of ['settings', 'documentation', 'blocks'] as const)
      expect(parseAiAnswer(raw, candidates, useCase).artifacts).toBeUndefined()
    expect(parseAiAnswer(raw, candidates).artifacts).toBeUndefined()
  })

  it('UNIT-SAAS-AIDE-04: génération invalide en repli code, broche inventée et directive Mermaid refusées', () => {
    const candidates = selectAiCandidates(HELP_AI_ENTRIES, 'câblage', 4)
    const raw = JSON.stringify({
      answer: 'Tentative.',
      sources: [0],
      artifacts: [
        { kind: 'wiring', title: 'Broche inventée', devices: [{ type: 'led', pins: { SIG: 'D99', GND: 'GND' } }] },
        { kind: 'mermaid', title: 'Directive', code: '%%{init: {"theme":"dark"}}%%\nflowchart TD\n A-->B' },
      ],
    })
    const result = parseAiAnswer(raw, candidates, 'help')
    expect(result.artifacts?.[0]).toMatchObject({ kind: 'code', language: 'svg' })
    expect(result.artifacts?.[1]).toMatchObject({ kind: 'code', language: 'mermaid' })
    const notSvg = parseAiAnswer(JSON.stringify({
      answer: 'x', sources: [],
      artifacts: [{ kind: 'svg', title: 'Pas un SVG', svg: '<div>bonjour</div>' }],
    }), candidates, 'help')
    expect(notSvg.artifacts?.[0]).toMatchObject({ kind: 'code', language: 'svg' })
    // SVG libre même valide : générique, jamais rendu (repli code),
    // seul le câblage structuré rendu comme l'éditeur s'affiche.
    const freeSvg = parseAiAnswer(JSON.stringify({
      answer: 'x', sources: [],
      artifacts: [{ kind: 'svg', title: 'SVG libre', svg: LED_SVG }],
    }), candidates, 'help')
    expect(freeSvg.artifacts?.[0]).toMatchObject({ kind: 'code', language: 'svg' })
    // Composant hors catalogue, connecteur manquant, broche
    // incompatible avec le signal : repli code.
    for (const devices of [
      [{ type: 'moteur-invente', pins: { SIG: 'D13' } }],
      [{ type: 'led', pins: { SIG: 'D13' } }],
      [{ type: 'potentiometer', pins: { OUT: 'D13', '5V': '5V', GND: 'GND' } }],
      [{ type: 'lcd', pins: { SDA: 'D4', SCL: 'A5', '5V': '5V', GND: 'GND' } }],
    ]) {
      const invalid = parseAiAnswer(JSON.stringify({
        answer: 'x', sources: [], artifacts: [{ kind: 'wiring', title: 'Invalide', devices }],
      }), candidates, 'help')
      expect(invalid.artifacts?.[0]).toMatchObject({ kind: 'code', language: 'svg' })
    }
    const click = parseAiAnswer(JSON.stringify({
      answer: 'x', sources: [],
      artifacts: [{ kind: 'mermaid', title: 'Clic', code: 'flowchart TD\n A-->B\n click A "https://exemple.fr"' }],
    }), candidates, 'help')
    expect(click.artifacts?.[0]).toMatchObject({ kind: 'code', language: 'mermaid' })
  })

  it('UNIT-SAAS-AIDE-05: sanitisation SVG stricte, script/événements/URL externes supprimés', () => {
    const hostile = '<svg viewBox="0 0 100 100" onload="alert(1)">'
      + '<script>alert(2)</script>'
      + '<foreignObject><div>html</div></foreignObject>'
      + '<image href="https://exemple.fr/x.png"/>'
      + '<a href="javascript:alert(3)"><rect x="1" y="1" width="10" height="10" onclick="alert(4)"/></a>'
      + '<text x="5" y="30" style="fill:red">D13</text></svg>'
    const clean = sanitizeHelpSvg(hostile)
    expect(clean).toContain('<rect')
    expect(clean).toContain('D13')
    expect(clean.replaceAll('http://www.w3.org/2000/svg', '')).not.toMatch(/script|foreignObject|image|onload|onclick|javascript:|https?:|style=/i)
    expect(sanitizeHelpSvg(LED_SVG)).toContain('Arduino Uno')
    expect(() => sanitizeHelpSvg('<svg viewBox="0 0 1 1"></svg>')).toThrow('invalide')
    expect(() => sanitizeHelpSvg('<p>pas un svg</p>')).toThrow('invalide')
  })

  it('UNIT-SAAS-AIDE-06: schéma Gemini artefacts pour help seulement, budget adapté, autres usages inchangés', () => {
    const candidates = selectAiCandidates(HELP_AI_ENTRIES, 'câblage LED', 4)
    const help = buildGeminiRequestBody('help', 'câblage LED en SVG ?', candidates)
    expect(help.generation_config.max_output_tokens).toBe(4000)
    expect(help.response_format.schema.required).toEqual(['answer', 'sources', 'artifacts'])
    expect(help.response_format.schema.properties).toHaveProperty('artifacts')
    const item = (help.response_format.schema.properties.artifacts as any).items
    expect(item.properties.kind.enum).toEqual(['wiring', 'mermaid'])
    expect(item.properties).not.toHaveProperty('svg')
    expect(item.properties.devices.items.properties.type.enum).toContain('led')
    for (const useCase of ['settings', 'documentation', 'blocks'] as const) {
      const body = buildGeminiRequestBody(useCase, 'génère un SVG', candidates)
      expect(body.generation_config.max_output_tokens).toBe(700)
      expect(body.response_format.schema.required).toEqual(['answer', 'sources'])
      expect(body.response_format.schema.properties).not.toHaveProperty('artifacts')
    }
  })

  it('UNIT-SAAS-AIDE-07: IA locale aide renvoie les artefacts, client Gemini les ignore hors aide', async () => {
    const candidates = selectAiCandidates(HELP_AI_ENTRIES, 'câblage LED', 4)
    const api = {
      availability: async () => 'available',
      create: async () => ({
        prompt: async () => JSON.stringify({
          answer: 'LED sur D13.', sources: [0],
          artifacts: [{ kind: 'wiring', title: 'LED', devices: LED_WIRING }],
        }),
        destroy: () => {},
      }),
    }
    const local = await searchWithLocalAi('câblage LED en SVG ?', candidates, api, 'help')
    expect(local.artifacts?.[0]?.kind).toBe('wiring')
    const localSettings = await searchWithLocalAi('réglage ?', candidates, api, 'settings')
    expect(localSettings.artifacts).toBeUndefined()

    const payload = {
      engine: 'gemini', model: 'gemini-3.5-flash-lite', answer: 'Réponse.',
      sources: [candidates[0]],
      artifacts: [{ kind: 'mermaid', title: 'Programme', code: MERMAID }],
    }
    const fetchFn = vi.fn(async () => new Response(JSON.stringify(payload), {
      status: 200, headers: { 'content-type': 'application/json' },
    })) as unknown as typeof fetch
    const geminiHelp = await searchWithGeminiComplete('help', 'diagramme ?', undefined, fetchFn)
    expect(geminiHelp.artifacts?.[0]?.kind).toBe('mermaid')
    for (const useCase of ['settings', 'documentation', 'blocks'] as const) {
      const bridled = await searchWithGeminiComplete(useCase, 'diagramme ?', undefined, fetchFn)
      expect(bridled.artifacts).toBeUndefined()
    }
  })

  it('UNIT-SAAS-AIDE-09: exemples de câblage sans le mot SVG déclenchent l’artefact, même si le modèle ne renvoie que des liens', () => {
    // Retour Nicolas 2026-12-19 : « des exemples de câblage » ne
    // donnait que les liens vers l'éditeur de câblage.
    const formulations: [string, string[] | null][] = [
      ['des exemples de câblage', ['led', 'button']],
      ['un exemple de câblage', ['led']],
      ['montre-moi un câblage', ['led']],
      ['comment brancher une LED ?', ['led']],
      ['où brancher le servomoteur ?', ['servo']],
      ['schéma de branchement pour un bouton poussoir', ['button']],
      ['un montage avec un buzzer et un potentiomètre', ['buzzer', 'potentiometer']],
      ['exemple de câblage en SVG pour une LED', ['led']],
      ['comment ouvrir l’éditeur de câblage ?', null],
      ['quel bloc utiliser pour déclarer une variable ?', null],
      ['mes élèves doivent-ils payer ?', null],
    ]
    for (const [question, expected] of formulations)
      expect(detectWiringIntent(question), question).toEqual(expected)

    // Modèle qui ne renvoie que des liens (artifacts vides) :
    // l'exemple du catalogue est ajouté d'office, sources citées.
    const candidates = selectAiCandidates(HELP_AI_ENTRIES, 'des exemples de câblage', 8)
    const linksOnly = JSON.stringify({
      answer: 'Ouvrez l’éditeur de câblage pour voir des exemples.',
      sources: [0], artifacts: [],
    })
    const result = parseAiAnswer(linksOnly, candidates, 'help', 'des exemples de câblage')
    expect(result.artifacts).toHaveLength(2)
    expect(result.artifacts?.[0]).toMatchObject({
      kind: 'wiring', devices: [{ type: 'led', pins: { SIG: 'D13', GND: 'GND' } }],
    })
    expect(result.artifacts?.[1]).toMatchObject({
      kind: 'wiring', devices: [{ type: 'button', pins: { SIG: 'D2', GND: 'GND' } }],
    })
    expect(result.sources.map(source => source.title))
      .toContain('Câblage — LED + résistance 220 Ω')
    // Composant nommé, artefact invalide du modèle : repli catalogue.
    const servo = parseAiAnswer(JSON.stringify({
      answer: 'Voici.', sources: [],
      artifacts: [{ kind: 'wiring', title: 'Invalide', devices: [{ type: 'servo', pins: { SIG: 'D99' } }] }],
    }), candidates, 'help', 'comment brancher un servo ?')
    expect(servo.artifacts).toHaveLength(1)
    expect(servo.artifacts?.[0]).toMatchObject({
      kind: 'wiring', devices: [{ type: 'servo', pins: { SIG: 'D9', '5V': '5V', GND: 'GND' } }],
    })
    // Artefact valide du modèle conservé, pas de doublon.
    const model = parseAiAnswer(JSON.stringify({
      answer: 'LED sur D5.', sources: [],
      artifacts: [{ kind: 'wiring', title: 'LED sur D5', devices: [{ type: 'led', pins: { SIG: 'D5', GND: 'GND' } }] }],
    }), candidates, 'help', 'exemple de câblage LED')
    expect(model.artifacts).toHaveLength(1)
    expect(model.artifacts?.[0]).toMatchObject({ title: 'LED sur D5' })
    // Prompt renforcé dès l'intention détectée, bridage hors aide.
    const prompt = buildAiMessages('help', 'des exemples de câblage', candidates)
    expect(prompt.system).toContain('Demande de câblage détectée')
    expect(prompt.system).toContain('jamais seulement des liens vers l’éditeur de câblage')
    expect(buildAiMessages('documentation', 'des exemples de câblage', candidates).system)
      .not.toContain('Demande de câblage détectée')
    // Hors aide, aucun artefact même avec intention câblage.
    expect(parseAiAnswer(linksOnly, candidates, 'documentation', 'des exemples de câblage')
      .artifacts).toBeUndefined()
  })
  it('UNIT-SAAS-AIDE-08: câblage Aide rendu trait pour trait comme l’éditeur, mêmes constantes', () => {
    const svg = renderHelpWiringSvg(
      [{ type: 'led', label: 'LED + résistance 220 Ω', pins: { SIG: 'D13', GND: 'GND' } }],
      'LED sur D13',
    )
    // Même canvas, fond, grille, carte, boîte et fils que l'éditeur.
    expect(svg).toContain(`viewBox="0 0 ${WIRING_CANVAS.width} ${WIRING_CANVAS.height}"`)
    expect(svg).toContain(`fill="${WIRING_CANVAS.background}"`)
    expect(svg).toContain('id="help-wiring-grid"')
    expect(svg).toContain('fill="url(#help-wiring-grid)"')
    expect(svg).toContain(`x="${WIRING_BOARD.x}" y="${WIRING_BOARD.y}" width="${WIRING_BOARD.width}" height="${WIRING_BOARD.height}"`)
    expect(svg).toContain(`fill="${WIRING_BOARD.fill}"`)
    expect(svg).toContain('ARDUINO')
    expect(svg).toContain('UNO R3')
    expect(svg).toContain('ATmega328P')
    expect(svg).toContain('USB / ALIMENTATION')
    expect(svg).toContain(`width="${WIRING_DEVICE_BOX.width}" height="${WIRING_DEVICE_BOX.height}"`)
    expect(svg).toContain(`fill="${WIRING_DEVICE_BOX.fill}"`)
    expect(svg).toContain('transform="translate(45,55)"')
    expect(svg).toContain('SIG : D13')
    expect(svg).toContain('GND : GND')
    // Fils courbes de l'éditeur : SIG D13 bleu, GND gris, 2.4, .92.
    expect(svg).toContain('d="M332,347 C275.5,347 275.5,79 219,79"')
    expect(svg).toContain('stroke="#38bdf8"')
    expect(svg).toContain('stroke="#94a3b8"')
    expect(svg).toContain('stroke-width="2.4"')
    expect(svg).toContain('opacity="0.92"')
    // Broches D/A toutes étiquetées comme dans l'éditeur.
    for (const pin of ['D0', 'D13', 'A0', 'A5', '5V', 'GND'])
      expect(svg).toContain(`>${pin}</text>`)
    // Le rendu brut partagé et le rendu Aide sanitisé coïncident sur
    // les marqueurs visuels (seul l'id de grille diffère).
    const raw = renderWiringDiagramSvg(
      [{ type: 'led', label: 'LED + résistance 220 Ω', pins: { SIG: 'D13', GND: 'GND' } }])
    for (const marker of ['#0b1220', '#125569', '#111e32', 'ARDUINO', 'SIG : D13'])
      expect(raw).toContain(marker)
    expect(svg.replaceAll('http://www.w3.org/2000/svg', ''))
      .not.toMatch(/<script|onload|onclick|javascript:|https?:/i)
  })
})
