import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { resolve, join, dirname, relative } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const req = (condition, label) => { if (!condition) throw new Error(label) }
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const sections = ['Contexte', 'Objectifs', 'Description', 'Contraintes et limites', 'Validation', 'Références']
const coreFields = ['id', 'titre', 'type', 'statut', 'mise_a_jour']
const required = [
  'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'CONVENTIONS.md', '.aider.conf.yml',
  '.github/copilot-instructions.md', '.windsurf/rules/00-project.md',
  '.clinerules/01-project.md', '.roo/rules/01-project.md', '.continue/rules/01-project.md',
  '.kiro/steering/project.md', '.junie/playbook.md',
  '.cursor/rules/00-project.mdc', 'docs/agents/README.md', 'docs/agents/ROUTING.md',
]
const roles = ['architecture-reviewer', 'vue-ui-engineer', 'workspace-blocks-engineer',
  'arduino-codegen-engineer', 'simulator-engineer', 'test-quality-engineer', 'docs-adr-engineer']
const skills = ['edit-block-tree', 'build-arduino-sketch', 'extend-simulator',
  'preserve-vue-design', 'verify-vitest-coverage', 'sync-documentation']
for (const role of roles) {
  required.push(`.claude/agents/${role}.md`, `.github/agents/${role}.agent.md`)
}
for (const skill of skills) required.push(`.agents/skills/${skill}/SKILL.md`)
const scoped = ['app/components', 'app/composables', 'shared/data', 'app/services',
  'app/stores', 'app/assets/css', 'shared/types', 'tests', 'docs']
for (const path of scoped) required.push(`${path}/AGENTS.md`)
for (const path of required) req(existsSync(resolve(root, path)), `Fichier manquant: ${path}`)
req(read('CLAUDE.md').includes('@AGENTS.md'), 'CLAUDE.md doit importer AGENTS.md avec @AGENTS.md')
req(read('.aider.conf.yml').includes('CONVENTIONS.md'), 'Aider doit lire CONVENTIONS.md')
req(read('.github/workflows/coverage.yml').includes('npm run agents:check'), 'Le workflow ne valide pas les règles')

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(item => {
    const path = join(directory, item.name)
    return item.isDirectory() ? files(path) : item.isFile() ? [path] : []
  })
}
const all = files(root).filter(path => !path.includes('/node_modules/') && !path.includes('/dist/') && !path.includes('/coverage/') && !path.includes('/.output/') && !path.includes('/.nuxt/') && !path.includes('/.data/') && !path.includes('/public/arduino-toolchain/'))
const markdowns = all.filter(path => /\.mdc?$|\.agent\.md$/.test(path))
const names = new Set()
for (const file of markdowns) {
  const path = relative(root, file).replaceAll('\\', '/')
  const content = readFileSync(file, 'utf8')
  const front = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
  req(front, `${path}: frontmatter manquant`)
  for (const key of coreFields) req(new RegExp(`^${key}:`, 'm').test(front[1]), `${path}: clé ${key} manquante`)
  const id = front[1].match(/^id:\s*(.*)$/m)?.[1]
  req(!names.has(id), `${path}: id en double (${id})`)
  names.add(id)
  let last = -1
  for (const section of sections) {
    const at = content.indexOf(`\n## ${section}\n`, last + 1)
    req(at >= 0, `${path}: section absente/désordonnée: ${section}`)
    last = at
  }
  if (path.startsWith('.agents/skills/')) {
    for (const key of ['name', 'description']) req(new RegExp(`^${key}:`, 'm').test(front[1]), `${path}: champ Agent Skills '${key}' manquant`)
  }
  if (path.startsWith('.github/agents/') || path.startsWith('.claude/agents/')) {
    req(/^name:/m.test(front[1]) && /^description:/m.test(front[1]), `${path}: profil agent sans name/description`)
  }
  if (path.startsWith('.github/instructions/')) req(/^applyTo:/m.test(front[1]), `${path}: applyTo manquant`)
  if (path.startsWith('.cursor/rules/')) req(/^alwaysApply:/m.test(front[1]), `${path}: alwaysApply manquant`)
  if (path.startsWith('.windsurf/rules/')) req(/^trigger:/m.test(front[1]), `${path}: trigger manquant`)
}

// Verify key referenced implementation paths; don't rewrite src code.
for (const path of ['shared/types/blocks.ts','shared/data/blocks.ts','app/stores/workspace.ts',
 'app/stores/simulator.ts','app/services/arduinoCode.ts','app/composables/useSimulationClock.ts',
 'tests/unit/workspace.test.ts','tests/components/components.test.ts','tests/components/cssModules.test.ts','tests/e2e/desktop.spec.ts','nuxt.config.ts','vitest.config.ts']) req(existsSync(resolve(root,path)), `Source absente : ${path}`)
console.log(`Agent configuration validée : ${required.length} fichiers requis, ${markdowns.length} Markdown, ${roles.length} profils/plateforme, ${skills.length} skills.`)
