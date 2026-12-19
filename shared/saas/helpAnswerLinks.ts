// Liens directs documentation dans la réponse IA Aide / Support
// (demande Nicolas 2026-12-19 : « si certaines parties de réponse IA
// pointent vers une page de la documentation, n'hésite pas a placer
// le lien pour y accéder directement en plus du reste de
// l'exploitation »). L'application — jamais le modèle — place le
// lien : seuls les href /docs/… des sources réellement citées
// (catalogue réel, validées en amont) peuvent devenir des liens.
// Un lien Markdown ou une URL inventés par le modèle sont réduits à
// leur texte. Le reste de la réponse (texte, artefacts, sources)
// est inchangé : le lien s'ajoute, il ne remplace rien.
export interface HelpAnswerSegment { text: string, href?: string }
export interface HelpAnswerSource { title: string, href: string }

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Nom affichable d'une source : « Bloc « Variable » » → Variable. */
function sourceName(title: string): string {
  const quoted = title.match(/«\s*(.+?)\s*»/)?.[1]?.trim()
  return quoted || title.trim()
}

/**
 * Découpe la réponse en segments texte / lien documentation.
 * Pour chaque source documentation citée, la première mention est
 * liée : lien Markdown validé, URL littérale du catalogue, titre
 * exact, nom entre guillemets « … », ou « bloc <Nom> ». Aucun lien
 * hors sources citées, une seule fois par page, sans chevauchement.
 */
export function helpAnswerSegments(
  answer: string,
  sources: readonly HelpAnswerSource[],
): HelpAnswerSegment[] {
  if (!answer) return []
  const docSources = sources.filter(source =>
    source.href.startsWith('/docs/') && source.href.length <= 300
    && !source.href.includes('..'))
  const byHref = new Map(docSources.map(source => [source.href, source]))
  interface Match { start: number, end: number, text: string, href: string }
  const matches: Match[] = []
  const linked = new Set<string>()
  const overlaps = (start: number, end: number) =>
    matches.some(match => start < match.end && end > match.start)
  const add = (start: number, end: number, text: string, href: string) => {
    if (linked.has(href) || overlaps(start, end)) return
    matches.push({ start, end, text, href })
    linked.add(href)
  }

  // 1. Liens Markdown émis par le modèle : conservés uniquement si
  //    la cible est une source documentation citée, sinon texte seul
  //    (jamais de lien inventé rendu).
  const markdownLink = /\[([^\]\n]{1,120})\]\(([^)\s]{1,300})\)/g
  const stripped: { start: number, end: number, text: string }[] = []
  for (const match of answer.matchAll(markdownLink)) {
    const href = match[2]!
    if (byHref.has(href)) add(match.index, match.index + match[0].length, match[1]!, href)
    else stripped.push({ start: match.index, end: match.index + match[0].length, text: match[1]! })
  }

  // 2. Mentions dans le texte, source par source (titres longs
  //    d'abord pour éviter qu'un nom court masque un titre complet).
  const ordered = [...docSources].sort((a, b) =>
    sourceName(b.title).length - sourceName(a.title).length)
  for (const source of ordered) {
    if (linked.has(source.href)) continue
    const name = sourceName(source.title)
    const patterns = [
      escapeRegExp(source.href),
      escapeRegExp(source.title),
      `«\\s*${escapeRegExp(name)}\\s*»`,
      `(?<![\\p{L}\\p{N}])bloc\\s+${escapeRegExp(name)}(?![\\p{L}\\p{N}])`,
      // Nom seul uniquement s'il est assez distinctif (≥ 4 lettres
      // et pas un mot générique de la réponse).
      ...(name.length >= 4 ? [`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`] : []),
    ]
    for (const pattern of patterns) {
      const found = new RegExp(pattern, 'iu').exec(answer)
      if (found && !overlaps(found.index, found.index + found[0].length)
        && !stripped.some(item => found.index < item.end
          && found.index + found[0].length > item.start)) {
        add(found.index, found.index + found[0].length, found[0], source.href)
        break
      }
    }
  }

  // 3. Reconstruction : texte inchangé hors liens et liens Markdown
  //    non validés (réduits à leur libellé).
  const cuts = [
    ...matches.map(match => ({ ...match, href: match.href as string | undefined })),
    ...stripped.map(item => ({ ...item, href: undefined as string | undefined })),
  ].sort((a, b) => a.start - b.start)
  const segments: HelpAnswerSegment[] = []
  let cursor = 0
  for (const cut of cuts) {
    if (cut.start > cursor) segments.push({ text: answer.slice(cursor, cut.start) })
    segments.push(cut.href ? { text: cut.text, href: cut.href } : { text: cut.text })
    cursor = cut.end
  }
  if (cursor < answer.length) segments.push({ text: answer.slice(cursor) })
  return segments.filter(segment => segment.text.length > 0)
}
