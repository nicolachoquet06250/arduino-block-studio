import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blockDefinitions } from '#shared/data/blocks'
import { HELP_BLOCK_ENTRIES, blockDocsHref } from '#shared/saas/helpAiKnowledge'
import { helpAnswerSegments } from '#shared/saas/helpAnswerLinks'
import { buildAiMessages } from '#shared/saas/aiSearch'

// SPEC-90 (Nicolas 2026-12-19) : lien direct documentation dans la
// réponse IA aide, liens réels du catalogue uniquement.
const manifest = JSON.parse(readFileSync(
  resolve(process.cwd(), 'scripts/block-doc-paths.json'), 'utf8')) as {
  blocks: Record<string, { path: string }>
}
const variableHref = '/docs/blocks/donnees-et-operations/variables-et-memoire/variable/'

describe('liens documentation aide IA (SPEC-90)', () => {
  it('UNIT-SAAS-AIDE-10: chaque bloc pointe vers sa page de documentation réelle du manifest', () => {
    const keys = Object.keys(blockDefinitions) as (keyof typeof blockDefinitions)[]
    expect(keys).toHaveLength(75)
    for (const key of keys) {
      const expected = '/docs/blocks/' + manifest.blocks[key]!.path.replace(/\.md$/, '') + '/'
      expect(blockDocsHref(key), key).toBe(expected)
      // La page existe vraiment dans docs/blocks (aucun lien inventé).
      expect(existsSync(resolve(process.cwd(), 'docs/blocks', manifest.blocks[key]!.path)), key)
        .toBe(true)
    }
    // Les sources aide portent ce lien direct, plus le générique.
    expect(HELP_BLOCK_ENTRIES).toHaveLength(75)
    expect(HELP_BLOCK_ENTRIES.every(entry =>
      entry.href.startsWith('/docs/blocks/') && entry.href !== '/docs/blocks/')).toBe(true)
    expect(HELP_BLOCK_ENTRIES.find(entry => entry.title === 'Bloc « Variable »')?.href)
      .toBe(variableHref)
    expect(new Set(HELP_BLOCK_ENTRIES.map(entry => entry.href)).size).toBe(75)
  })

  it('UNIT-SAAS-AIDE-11: mention citée liée une fois, reste du texte inchangé', () => {
    const sources = [{ title: 'Bloc « Variable »', href: variableHref }]
    const answer = 'Utilisez le bloc « Variable », catégorie Variables & mémoire, en mode init. '
      + 'Le bloc Variable se relit ensuite par son nom.'
    const segments = helpAnswerSegments(answer, sources)
    expect(segments.filter(segment => segment.href)).toEqual([
      { text: 'bloc « Variable »', href: variableHref },
    ])
    expect(segments.map(segment => segment.text).join('')).toBe(answer)
    // Nom seul distinctif, titre exact et URL littérale du catalogue.
    expect(helpAnswerSegments('Le bloc Variable déclare la valeur.', sources)
      .filter(segment => segment.href)).toEqual([{ text: 'bloc Variable', href: variableHref }])
    expect(helpAnswerSegments(`Voir ${variableHref} pour le détail.`, sources)
      .filter(segment => segment.href)).toEqual([{ text: variableHref, href: variableHref }])
    // Source non documentation (éditeur) ou absente : aucun lien.
    expect(helpAnswerSegments('Ouvrez le bloc Variable.', [
      { title: 'Câblage — LED', href: '/editor/?mode=wiring' },
    ]).every(segment => !segment.href)).toBe(true)
    expect(helpAnswerSegments('Le bloc Variable.', []).every(segment => !segment.href)).toBe(true)
  })

  it('UNIT-SAAS-AIDE-12: lien Markdown inventé réduit au texte, lien catalogue conservé', () => {
    const sources = [{ title: 'Bloc « Variable »', href: variableHref }]
    const invented = helpAnswerSegments(
      'Voir [la fiche](https://exemple.fr/variable) et [Variable](/docs/blocks/invente/).', sources)
    expect(invented.every(segment => !segment.href)).toBe(true)
    expect(invented.map(segment => segment.text).join(''))
      .toBe('Voir la fiche et Variable.')
    const valid = helpAnswerSegments(`Voir [la fiche Variable](${variableHref}) en détail.`, sources)
    expect(valid.filter(segment => segment.href))
      .toEqual([{ text: 'la fiche Variable', href: variableHref }])
    expect(valid.map(segment => segment.text).join('')).toBe('Voir la fiche Variable en détail.')
  })

  it('UNIT-SAAS-AIDE-13: prompt aide demande le nom exact, lien placé par l’application', () => {
    const { system } = buildAiMessages('help', 'quel bloc pour une variable ?', [{
      title: 'Bloc « Variable »', sourcePath: 'Catalogue des blocs',
      href: variableHref, excerpt: 'Bloc « Variable », mode init.',
    }])
    expect(system).toContain('nomme-le exactement')
    expect(system).toContain('lien direct vers sa page de documentation')
    expect(system).toContain('n’écris donc aucune URL inventée')
    // Les autres usages restent bridés : pas cette consigne.
    const docs = buildAiMessages('documentation', 'variable', [])
    expect(docs.system).not.toContain('lien direct vers sa page de documentation')
  })
})
