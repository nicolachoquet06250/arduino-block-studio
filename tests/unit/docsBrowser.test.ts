import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  docsEntries, docsHomeHref, docsHref, findDocsPage, isDocsLocation,
  makeDocsTree, resolveDocsLink, routeForMarkdown,
} from '@/services/docsCatalog'
import { renderDocsMarkdown } from '@/services/docsMarkdown'
import type { DocsEntry } from '@/services/docsCatalog'

const fake = (content: string): DocsEntry => ({
  sourcePath: 'docs/technique/test.md',
  route: 'technique/test',
  href: docsHref('technique/test'),
  title: 'Test', content,
})
const findBySource = (source: string) => docsEntries.find(entry => entry.sourcePath === source)!

function markdownPaths(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = resolve(dir, entry.name)
    return entry.isDirectory() ? markdownPaths(path) : path.endsWith('.md') ? [path] : []
  })
}

describe('documentation browser', () => {
  it('UNIT-DOCSWEB-01: exposes every Markdown in docs through unique nested routes and tree navigation', () => {
    const files = markdownPaths(resolve('docs'))
    expect(docsEntries.length).toBe(files.length)
    expect(docsEntries.length).toBeGreaterThan(300)
    expect(new Set(docsEntries.map(entry => entry.route)).size).toBe(docsEntries.length)
    expect(docsEntries.every(entry => entry.sourcePath.startsWith('docs/'))).toBe(true)
    expect(docsEntries.every(entry => entry.title.length > 0)).toBe(true)
    expect(routeForMarkdown('docs/README.md')).toBe('')
    expect(routeForMarkdown('docs/blocks/README.md')).toBe('blocks')
    expect(routeForMarkdown('docs/technique/architecture.md')).toBe('technique/architecture')
    const tree = makeDocsTree()
    expect(tree.folders.find(folder => folder.name === 'blocks')).toBeDefined()
    expect(tree.folders.find(folder => folder.name === 'technique')).toBeDefined()
    const all = (folder: typeof tree): number =>
      folder.pages.length + folder.folders.reduce((sum, child) => sum + all(child), 0)
    expect(all(tree)).toBe(docsEntries.length)
  })

  it('UNIT-DOCSWEB-02: resolves local documents, screenshots and source references safely', () => {
    const index = findBySource('docs/blocks/README.md')
    expect(index).toBeDefined()
    const path = 'programmation-et-logique/programme/initialisation-setup.md'
    const screenshot = 'programmation-et-logique/programme/images/setup-palette.png'
    const url = resolveDocsLink(index, path)
    expect(url).toContain('/docs/blocks/programmation-et-logique/programme/initialisation-setup/')
    const imageUrl = resolveDocsLink(index, screenshot, true)
    expect(imageUrl).toBeTruthy()
    expect(imageUrl).toMatch(/(?:\.png|data:image\/png)/)
    expect(resolveDocsLink(index, '../../src/data/blocks.ts')).toContain(
      'github.com/nicolachoquet06250/arduino-block-studio/blob/main/src/data/blocks.ts')
    expect(resolveDocsLink(index, 'javascript:alert(1)')).toBeNull()
    expect(resolveDocsLink(index, 'data:text/html,%3Cscript%3E')).toBeNull()
    expect(resolveDocsLink(index, '//untrusted.example.com/x')).toBeNull()
    expect(resolveDocsLink(index, 'does-not-exist.png', true)).toBeNull()
  })

  it('UNIT-DOCSWEB-03: sanitizes HTML and dangerous URL schemes without losing GFM formatting', () => {
    const doc = fake('# Sécurité\n\n| Mode | État |\n|---|---|\n| I²C | OK |\n\n' +
      '```cpp\nvoid setup() {}\n```\n\n' +
      '<script>alert(1)</script>\n' +
      '<img src="x" onerror="alert(1)">\n' +
      '[Attaque](javascript:alert(1))\n\n[Site](https://example.com)\n')
    const html = renderDocsMarkdown(doc)
    expect(html).toContain('<table>')
    expect(html).toContain('<pre>')
    expect(html).toContain('id="securite"')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('href="javascript:')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).toContain('https://example.com')
  })

  it('UNIT-DOCSWEB-04: uses the GitHub Pages base path for deep routes and handles missing pages', () => {
    expect(isDocsLocation(docsHomeHref)).toBe(true)
    expect(findDocsPage(docsHomeHref)?.sourcePath).toBe('docs/README.md')
    const sample = docsEntries.find(entry => entry.sourcePath === 'docs/technique/architecture.md')!
    expect(sample).toBeDefined()
    expect(findDocsPage(sample.href)?.sourcePath).toBe(sample.sourcePath)
    expect(findDocsPage(sample.href + 'missing/')).toBeNull()
    expect(findDocsPage(docsHomeHref + '%ZZ/')).toBeNull()
    expect(isDocsLocation('/different/')).toBe(false)
    expect(docsHref('technique/architecture')).toBe(docsHomeHref + 'technique/architecture/')
    expect(existsSync(resolve('docs', 'technique', 'architecture.md'))).toBe(true)
  })
})
