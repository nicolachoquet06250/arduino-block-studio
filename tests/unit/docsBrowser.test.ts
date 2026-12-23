import { describe, expect, it } from 'vitest'
import { clampDiagramZoom, fencedLanguage, syntaxLanguage } from '~/services/docsCodeEnhancements'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  docsEntries, docsHomeHref, docsHref, findDocsPage, isDocsLocation,
  makeDocsTree, resolveDocsLink, routeForMarkdown,
} from '~/services/docsCatalog'
import { renderDocsMarkdown } from '~/services/docsMarkdown'
import type { DocsEntry } from '~/services/docsCatalog'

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
    expect(resolveDocsLink(index, '../../shared/data/blocks.ts')).toContain(
      'github.com/nicolachoquet06250/arduino-block-studio/blob/main/shared/data/blocks.ts')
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

  it('UNIT-DOCSWEB-05: represents each source directory exactly once at the correct hierarchy level', () => {
    const tree = makeDocsTree()
    const seenFolders = new Set<string>()
    const seenDocs = new Set<string>()
    const expectedFolders = new Set<string>()

    for (const page of docsEntries) {
      const segments = page.sourcePath.slice(5).split('/').slice(0, -1)
      for (let depth = 1; depth <= segments.length; depth++) {
        expectedFolders.add(segments.slice(0, depth).join('/'))
      }
    }
    const visit = (folder: typeof tree) => {
      const siblings = folder.folders.map(child => child.path)
      expect(new Set(siblings).size, 'Duplicate sibling under ' + folder.path).toBe(siblings.length)
      for (const page of folder.pages) {
        expect(page.sourcePath.slice(5).split('/').slice(0, -1).join('/')).toBe(folder.path)
        expect(seenDocs.has(page.sourcePath), 'Duplicate page ' + page.sourcePath).toBe(false)
        seenDocs.add(page.sourcePath)
      }
      for (const child of folder.folders) {
        expect(child.path.startsWith(folder.path ? folder.path + '/' : '')).toBe(true)
        expect(child.path.split('/').length).toBe(folder.path ? folder.path.split('/').length + 1 : 1)
        expect(seenFolders.has(child.path), 'Duplicate folder ' + child.path).toBe(false)
        seenFolders.add(child.path)
        visit(child)
      }
    }
    visit(tree)
    expect([...seenFolders].sort()).toEqual([...expectedFolders].sort())
    expect(seenDocs.size).toBe(docsEntries.length)

    const blockRoot = tree.folders.filter(folder => folder.path === 'blocks')
    expect(blockRoot).toHaveLength(1)
    expect(blockRoot[0]!.folders).toHaveLength(5)
    const programming = blockRoot[0]!.folders.filter(folder =>
      folder.path === 'blocks/programmation-et-logique')
    expect(programming).toHaveLength(1)
    expect(programming[0]!.folders).toHaveLength(5)
    const program = programming[0]!.folders.filter(folder =>
      folder.path === 'blocks/programmation-et-logique/programme')
    expect(program).toHaveLength(1)
    expect(program[0]!.pages.some(page =>
      page.sourcePath.endsWith('/initialisation-setup.md'))).toBe(true)
  })

  it('UNIT-DOCSWEB-06: detects Mermaid and code fence languages and clamps diagram zoom', () => {
    const code = document.createElement('code')
    code.className = 'language-mermaid'
    expect(fencedLanguage(code)).toBe('mermaid')
    code.className = 'language-c++'
    expect(fencedLanguage(code)).toBe('c++')
    code.className = ''
    expect(fencedLanguage(code)).toBe('')
    expect(syntaxLanguage('ino')).toBe('cpp')
    expect(syntaxLanguage('C++')).toBe('cpp')
    expect(syntaxLanguage('ts')).toBe('typescript')
    expect(syntaxLanguage('sh')).toBe('bash')
    expect(syntaxLanguage('PY')).toBe('python')
    expect(syntaxLanguage('html')).toBe('xml')
    expect(syntaxLanguage('non-standard-language')).toBe('non-standard-language')
    expect(clampDiagramZoom(0.1)).toBe(0.35)
    expect(clampDiagramZoom(100)).toBe(100)
    expect(clampDiagramZoom(1.25)).toBe(1.25)
  })
})
