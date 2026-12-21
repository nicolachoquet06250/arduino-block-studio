import { readFileSync, readdirSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(process.cwd(), 'app')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

function vueFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = resolve(dir, name)
    if (statSync(path).isDirectory()) return vueFiles(path)
    return name.endsWith('.vue') ? [path] : []
  })
}

describe('lot 1 tokens redesign', () => {
  it('COMP-REDESIGN-01: definit les tokens Figma en light et en dark', () => {
    const css = read('assets/css/redesign.css')
    for (const token of ['--abs-brand: #00979d', '--abs-teal: #14b8a6', '--abs-amber: #d97706', '--abs-bg: #f6f8fb', '--abs-bg: #0a0f1e', '--abs-surface: #0f172a', '--abs-muted: #64748b', '--abs-line: #e2e8f0']) {
      expect(css).toContain(token)
    }
    expect(css).toContain('body:has([data-theme="dark"])')
    expect(css).toContain('--ui-bg: var(--abs-surface)')
    expect(css).toContain('font-family: var(--abs-font-code)')
  })

  it('COMP-REDESIGN-02: branche les tokens sur les surfaces principales', () => {
    for (const path of ['pages/index.vue', 'pages/abonnements.vue', 'pages/dashboard.vue', 'pages/admin.vue', 'pages/docs/[[...slug]].vue', 'components/saas/SaasShell.vue']) {
      expect(read(path), path).toContain('var(--abs-')
    }
  })

  it('COMP-REDESIGN-03: consomme les tokens largement dans les composants', () => {
    const usages = vueFiles(root).reduce((total, path) => total + (readFileSync(path, "utf8").match(/var\(--abs-/g)?.length ?? 0), 0)
    expect(usages).toBeGreaterThan(300)
  })
})
