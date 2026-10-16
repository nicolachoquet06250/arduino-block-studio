import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const folder = 'docs/blocks'
for (const filename of readdirSync(folder).filter(file => file.endsWith('.md'))) {
  const path = join(folder, filename)
  let text = readFileSync(path, 'utf8')
  const headingMatch = text.match(/^# [^\n]+\n/m)
  if (!headingMatch) throw new Error('Missing document title in ' + path)
  const afterHeading = headingMatch[0]
  if (!text.includes('\n## Contexte\n')) {
    const prelude = '\n## Contexte\n\nFiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.\n\n## Objectifs\n\nDécrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.\n'
    text = text.replace(afterHeading, afterHeading + prelude)
  }
  if (!text.includes('\n## Description\n')) {
    const insertion = '\n## Description\n\nCette documentation regroupe les blocs par catégorie et explique leur utilisation.\n'
    const point = text.indexOf('\n## Navigation\n')
    if (point < 0) throw new Error('No navigation marker in ' + path)
    text = text.slice(0, point) + insertion + text.slice(point)
  }
  if (!text.includes('\n## Contraintes et limites\n')) {
    const marker = '\n## Références\n'
    if (!text.includes(marker)) throw new Error('Missing references in ' + path)
    const extra = '\n## Contraintes et limites\n\nLes captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.\n\n## Validation\n\nContrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.\n'
    text = text.replace(marker, extra + marker)
  }
  writeFileSync(path, text)
}
console.log('Markdown block documentation normalized')
