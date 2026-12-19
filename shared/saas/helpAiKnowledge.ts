// Corpus de la recherche IA Aide / Support (SPEC-87, demande Nicolas
// 2026-12-19) : uniquement dans l'aide, l'IA (locale prioritaire ou
// Gemini en repli) peut aussi répondre sur les blocs et le câblage et
// générer un exemple SVG ou un diagramme Mermaid. Elle ne reçoit que
// des extraits réels présélectionnés dans ce corpus partagé
// client/serveur : contenu d'aide (helpContent.ts), catalogue réel des
// blocs (shared/data/blocks.ts : titres, catégories, champs, options,
// valeurs par défaut) et catalogue réel de câblage Arduino Uno
// (shared/data/wiringCatalog.ts : composants, connecteurs, broches par
// défaut). Aucun bloc, composant ou broche hors de ces catalogues ne
// peut être cité comme source. Les autres recherches IA (paramètres,
// documentation, blocs) n'utilisent pas ce corpus et restent bridées
// à leur rôle (SPEC-83/85).
import { blockDefinitions, categories, categoryFamilies } from '#shared/data/blocks'
import { wiringCatalog } from '#shared/data/wiringCatalog'
import { HELP_ENTRIES } from '#shared/saas/helpContent'
import type { BlockKey } from '#shared/types/blocks'

export interface HelpAiEntry {
  title: string
  sourcePath: string
  href: string
  content: string
  tab?: string
}

const categoryLabel = (key: string) =>
  categories.find(category => category.key === key)?.label ?? key

/** Mots-clés dérivés des modes réels du bloc, pour la présélection. */
function blockKeywords(key: BlockKey): string {
  const definition = blockDefinitions[key]
  const modes = definition.fields
    ?.find(field => field.name === 'mode')?.options?.map(String) ?? []
  const words: string[] = ['bloc', 'utiliser', 'documentation']
  if (modes.includes('init') || modes.includes('declare'))
    words.push('déclarer', 'déclaration', 'initialiser', 'initialisation', 'créer')
  if (modes.includes('use')) words.push('utiliser', 'lire', 'référencer')
  if (modes.includes('assign')) words.push('affecter', 'assigner', 'modifier')
  if (definition.fields?.some(field => field.name === 'pin' || field.name.endsWith('Pin')))
    words.push('broche', 'câblage', 'brancher')
  return words.join(' ')
}

function blockContent(key: BlockKey): string {
  const definition = blockDefinitions[key]
  const fields = (definition.fields ?? []).map((field) => {
    const options = field.options?.length ? ` choix : ${field.options.join(', ')} ;` : ''
    const fallback = field.default !== undefined && !Array.isArray(field.default)
      ? ` valeur par défaut : ${String(field.default)} ;` : ''
    const unit = field.unit ? ` unité : ${field.unit} ;` : ''
    return `champ ${field.name} (${field.type})${options}${fallback}${unit}`
  }).join(' ')
  const container = definition.type === 'container'
    ? 'Bloc conteneur : il contient d’autres blocs.' : 'Bloc simple, sans enfants.'
  return [
    `Bloc « ${definition.title} » (identifiant ${key}), catégorie ${categoryLabel(definition.category)} de la palette.`,
    container,
    fields ? `Réglages réels : ${fields}` : 'Aucun réglage.',
    `Mots-clés : ${blockKeywords(key)}.`,
  ].join(' ')
}

/**
 * Lien direct vers la page de documentation réelle d'un bloc
 * (demande Nicolas 2026-12-19 : « si certaines parties de réponse IA
 * pointent vers une page de la documentation, n'hésite pas a placer
 * le lien pour y accéder directement »). Même slugification que les
 * fiches docs/blocks/<famille>/<catégorie>/<bloc>.md (vérifiée contre
 * scripts/block-doc-paths.json par les tests unitaires : les 75
 * blocs, aucun lien inventé ni générique /docs/blocks/).
 */
const docsSlug = (value: string) => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' et ')
  .replace(/\+/g, ' plus ').replace(/[−–-]/g, ' ')
  .replace(/×/g, ' multiplication ').replace(/÷/g, ' division ')
  .replace(/%/g, ' pourcent ').replace(/²/g, '2').replace(/\|/g, ' ou ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-+/g, '-')
export function blockDocsHref(key: BlockKey): string {
  const definition = blockDefinitions[key]
  const category = categories.find(item => item.key === definition.category)!
  const family = categoryFamilies.find(item => item.key === category.family)!
  return '/docs/blocks/' + docsSlug(family.label) + '/' + docsSlug(category.label)
    + '/' + docsSlug(definition.title) + '/'
}

export const HELP_BLOCK_ENTRIES: HelpAiEntry[] = (Object.keys(blockDefinitions) as BlockKey[])
  .map(key => ({
    title: `Bloc « ${blockDefinitions[key].title} »`,
    sourcePath: `Catalogue des blocs — ${categoryLabel(blockDefinitions[key].category)}`,
    href: blockDocsHref(key),
    content: blockContent(key)
      + ` Page de documentation du bloc : ${blockDocsHref(key)} (lien direct placé par l’application quand ce bloc est cité).`,
  }))

export const HELP_WIRING_ENTRIES: HelpAiEntry[] = wiringCatalog.map(item => ({
  title: `Câblage — ${item.title}`,
  sourcePath: 'Éditeur de câblage Arduino Uno',
  href: '/editor/?mode=wiring',
  content: [
    `Exemple de câblage, schéma SVG, brancher ${item.title} sur Arduino Uno (type ${item.type}).`,
    'Connexions réelles du catalogue de câblage : '
      + item.connectors.map(connector =>
        `${connector.name} (${connector.kind}) vers la broche ${connector.defaultPin} par défaut`).join(' ; ')
      + '.',
    'Broches Arduino Uno disponibles : D0 à D13, A0 à A5, 5V et GND.',
    'Le schéma indique des connexions logiques ; il ne certifie pas la sécurité électrique.',
  ].join(' '),
}))

/** Entrée d'orientation : ce que l'aide peut générer, et où. */
export const HELP_DIAGRAM_ENTRY: HelpAiEntry = {
  title: 'Exemples de câblage et diagrammes Mermaid dans l’aide',
  sourcePath: 'Aide / Support — recherche IA',
  href: '',
  content: [
    'Dans la recherche Aide et support uniquement, demandez un exemple de câblage (avec ou sans le mot SVG : « exemples de câblage », « comment brancher une LED »),',
    '(schéma des connexions Arduino Uno fondé sur le catalogue de câblage réel,',
    'rendu exactement comme dans l’éditeur de câblage : carte Uno R3, fond sombre',
    'à grille pointillée, boîtes composants et fils colorés par signal)',
    'ou un diagramme Mermaid (par exemple flowchart du programme : Initialisation (Setup),',
    'Boucle Infinie (Loop), conditions et actions des blocs réels du catalogue).',
    'Vous pouvez aussi demander quel bloc utiliser, par exemple pour déclarer une variable :',
    'la réponse cite le catalogue des blocs et la documentation.',
    'Ces générations ne sont pas proposées dans la recherche de paramètres ni dans la documentation.',
  ].join(' '),
}

/** Corpus complet de l'aide : aide + blocs + câblage + orientation. */
export const HELP_AI_ENTRIES: HelpAiEntry[] = [
  ...HELP_ENTRIES.map(entry => ({
    title: entry.title, sourcePath: entry.section,
    href: entry.href ?? '', content: entry.content, tab: entry.tab,
  })),
  HELP_DIAGRAM_ENTRY,
  ...HELP_BLOCK_ENTRIES,
  ...HELP_WIRING_ENTRIES,
]
