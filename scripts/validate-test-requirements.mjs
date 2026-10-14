import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = process.cwd()
const required = join(root, 'docs/exigences-tests')
const specs = readdirSync(join(root, 'e2e')).filter(x => x.endsWith('.spec.ts'))
const markdown = readdirSync(required).filter(x => x.endsWith('.md') && x !== 'README.md')
let failures = []
for (const filename of [...readdirSync(join(root,'tests')).filter(x=>x.endsWith('.test.ts')).map(x=>`tests/${x}`), ...specs.map(x=>`e2e/${x}`)]) {
  const source = readFileSync(join(root,filename),'utf8')
  const cases = [...source.matchAll(/\b(?:it|test)\(['"](.+?)['"]\s*,/g)].map(m=>m[1])
  if(filename === 'tests/workspace.test.ts') cases.push(...['blink','potentiometer','matrix','buzzer','serial'].map(x=>`loads example ${x}`))
  for (const rawTitle of cases) {
    const title = rawTitle.replace(/^E2E-[A-Z]\d{2}: /, '')
    const matches = markdown.filter(md => readFileSync(join(required,md),'utf8').includes(`- Nom / identification : \`${title}\``) && readFileSync(join(required,md),'utf8').includes(`../../${filename}`))
    if(matches.length!==1) failures.push(`${filename}: ${title} requires exactly one document (found ${matches.length})`)
  }
}
for (const filename of markdown) {
  const body = readFileSync(join(required, filename),'utf8')
  for (const part of ['id:', 'titre:', 'type:', 'statut:', 'mise_a_jour:', '# Exigence de test', '## Contexte', '## Objectifs', '## Description', '## Contraintes et limites', '## Validation', '## Références']) {
    if(!body.includes(part)) failures.push(`${filename}: missing ${part}`)
  }
}
if(failures.length){ console.error(failures.join('\n')); process.exit(1) }
console.log(`Validated ${markdown.length} test requirements across ${specs.length} Playwright suites.`)
