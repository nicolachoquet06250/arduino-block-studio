import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve, normalize } from 'node:path'

const root = process.cwd()
const docsDir = join(root, 'docs/exigences-tests')
const suiteGroups = [
  ['tests/unit', '.test.ts'],
  ['tests/components', '.test.ts'],
  ['tests/e2e', '.spec.ts'],
]
const suites = suiteGroups.flatMap(([directory, suffix]) =>
  readdirSync(join(root, directory)).filter(file => file.endsWith(suffix)).map(file => `${directory}/${file}`)
)
const markdown = readdirSync(docsDir).filter(file => file.endsWith('.md') && file !== 'README.md')
const docs = new Map(markdown.map(file => [file, readFileSync(join(docsDir, file), 'utf8')]))
const failures = []
const linked = new Map()

for (const filename of suites) {
  const source = readFileSync(join(root, filename), 'utf8')
  const cases = [...source.matchAll(/\b(?:it|test)\(['"](.+?)['"]\s*,/g)].map(match => match[1])
  if (filename === 'tests/unit/workspace.test.ts') {
    cases.push(...['blink', 'potentiometer', 'matrix', 'buzzer', 'serial'].map(name => `loads example ${name}`))
  }
  for (const raw of cases) {
    const title = raw.replace(/^E2E-[A-Z]\d{2}: /, '')
    const matching = [...docs].filter(([, body]) =>
      body.includes(`- Nom / identification : \`${title}\``) &&
      body.includes(`../../${filename}`)
    )
    if (matching.length !== 1) failures.push(`${filename}: ${title}: expected 1 requirement, found ${matching.length}`)
    else linked.set(matching[0][0], (linked.get(matching[0][0]) ?? 0) + 1)
  }
}

for (const [filename, body] of docs) {
  for (const section of ['id:', 'titre:', 'type:', 'statut:', 'mise_a_jour:', '# Exigence de test',
    '## Contexte', '## Objectifs', '## Description', '## Contraintes et limites', '## Validation', '## Références']) {
    if (!body.includes(section)) failures.push(`${filename}: missing ${section}`)
  }
  const match = body.match(/- Fichier de test : \[\`([^\`]+)\`\]\(([^)]+)\)/)
  if (!match) { failures.push(`${filename}: missing linked test`); continue }
  const [, label, href] = match
  if (!existsSync(join(root, label))) failures.push(`${filename}: source file missing: ${label}`)
  if (normalize(resolve(docsDir, href)) !== normalize(resolve(root, label))) {
    failures.push(`${filename}: incorrect relative link ${href}`)
  }
  if ((linked.get(filename) ?? 0) !== 1) failures.push(`${filename}: expected exactly 1 case, found ${linked.get(filename) ?? 0}`)
}

if (failures.length) { console.error(failures.join('\n')); process.exit(1) }
console.log(`Validated ${markdown.length} test requirements across ${suites.length} suites in tests/unit, tests/components and tests/e2e.`)
