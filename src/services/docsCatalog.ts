/**
 * Documentation browser source of truth: every Markdown file below /docs,
 * including future files, is discovered automatically by Vite.
 */
const markdownFiles = import.meta.glob('../../docs/**/*.md', {
  eager: true, query: '?raw', import: 'default',
}) as Record<string, string>
const imageFiles = import.meta.glob('../../docs/**/*.{png,jpg,jpeg,gif,webp,svg,avif}', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>

export interface DocsEntry {
  sourcePath: string
  route: string
  href: string
  title: string
  content: string
}
export interface DocsFolder {
  name: string
  path: string
  folders: DocsFolder[]
  pages: DocsEntry[]
}
export const siteBase = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/'
export const editorHref = siteBase + 'editor/'
export const docsHomeHref = siteBase + 'docs/'

function getSourcePath(globKey: string): string {
  const index = globKey.lastIndexOf('/docs/')
  if (index < 0) throw new Error('Unexpected documentation asset: ' + globKey)
  return globKey.slice(index + 1)
}
function frontmatter(raw: string): { title: string; content: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) return { title: '', content: raw }
  const title = match[1]!.match(/^titre:\s*["']?(.+?)["']?\s*$/m)
  return { title: title?.[1]?.replace(/["']$/, '') ?? '', content: raw.slice(match[0].length) }
}
export function routeForMarkdown(sourcePath: string): string {
  if (!sourcePath.startsWith('docs/') || !sourcePath.endsWith('.md'))
    throw new Error('Not a documentation Markdown file: ' + sourcePath)
  const relative = sourcePath.slice(5, -3)
  if (relative === 'README') return ''
  if (relative.endsWith('/README')) return relative.slice(0, -7)
  return relative
}
export function docsHref(route: string): string {
  return docsHomeHref + route.split('/').filter(Boolean).map(encodeURIComponent).join('/')
    + (route ? '/' : '')
}
export const docsEntries: DocsEntry[] = Object.entries(markdownFiles).map(([path, markdown]) => {
  const sourcePath = getSourcePath(path)
  const route = routeForMarkdown(sourcePath)
  const { title: metadataTitle, content } = frontmatter(markdown)
  const heading = content.match(/^#\s+(.+)$/m)?.[1]?.trim()
  const title = metadataTitle || heading || sourcePath.split('/').pop()!.replace(/\.md$/, '')
  return { sourcePath, route, href: docsHref(route), title, content }
}).sort((a, b) => a.route.localeCompare(b.route, 'fr'))

const byRoute = new Map(docsEntries.map(entry => [entry.route, entry]))
const bySource = new Map(docsEntries.map(entry => [entry.sourcePath, entry]))
const byAsset = new Map(Object.entries(imageFiles).map(([path, url]) => [getSourcePath(path), url]))
if (byRoute.size !== docsEntries.length) throw new Error('Duplicate documentation routes')

export function findDocsPage(pathname: string): DocsEntry | null {
  const prefix = docsHomeHref
  if (pathname === prefix.slice(0, -1)) return byRoute.get('') ?? null
  if (!pathname.startsWith(prefix)) return null
  const tail = pathname.slice(prefix.length).replace(/^\/+|\/+$/g, '')
  try {
    const route = tail.split('/').map(decodeURIComponent).join('/')
    return byRoute.get(route) ?? null
  } catch { return null }
}
export function isDocsLocation(pathname: string): boolean {
  return pathname === docsHomeHref.slice(0, -1) || pathname.startsWith(docsHomeHref)
}

/** External source references remain usable after /docs Markdown is moved into routes. */
export function resolveDocsLink(current: DocsEntry, original: string, image = false): string | null {
  const href = original.trim()
  if (!href) return null
  if (href.startsWith('#')) return href
  if (/^(https?:|mailto:)/i.test(href)) return image && /^mailto:/i.test(href) ? null : href
  if (/^(?:\/\/|[a-z][a-z0-9+.-]*:)/i.test(href)) return null
  let resolved: URL
  try {
    resolved = new URL(href, 'https://docs.invalid/' + current.sourcePath)
  } catch { return null }
  if (resolved.origin !== 'https://docs.invalid') return null
  let source: string
  try { source = decodeURIComponent(resolved.pathname.slice(1)) }
  catch { return null }
  if (source.startsWith('docs/')) {
    if (image) return byAsset.get(source) ?? null
    const page = bySource.get(source) ?? (source.endsWith('/') ? bySource.get(source + 'README.md') : null)
    if (page) return page.href + resolved.hash
    const asset = byAsset.get(source)
    if (asset) return asset
  }
  if (image) return null
  // Cross-links to source files, tests and agents open the corresponding source on GitHub.
  if (source.startsWith('../') || source.includes('/../')) return null
  const external = 'https://github.com/nicolachoquet06250/arduino-block-studio/blob/main/'
  return external + source.split('/').map(encodeURIComponent).join('/') + resolved.hash
}
export function makeDocsTree(entries: DocsEntry[] = docsEntries): DocsFolder {
  const root: DocsFolder = { name: 'Documentation', path: '', folders: [], pages: [] }
  for (const page of entries) {
    const segments = page.sourcePath.slice(5).split('/').slice(0, -1)
    let parent = root
    for (const segment of segments) {
      // Identify folders by their canonical source path, never their display label.
      // e.g. "programmation-et-logique" displays as "programmation et logique":
      // comparing label to raw segment would recreate the same directory per page.
      const folderPath = [parent.path, segment].filter(Boolean).join('/')
      let folder = parent.folders.find(candidate => candidate.path === folderPath)
      if (!folder) {
        folder = { name: segment.replace(/-/g, ' '), path: folderPath, folders: [], pages: [] }
        parent.folders.push(folder)
      }
      parent = folder
    }
    parent.pages.push(page)
  }
  const sort = (folder: DocsFolder) => {
    folder.folders.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    folder.pages.sort((a, b) => {
      const aReadme = a.sourcePath.endsWith('/README.md')
      const bReadme = b.sourcePath.endsWith('/README.md')
      return aReadme === bReadme ? a.title.localeCompare(b.title, 'fr') : aReadme ? -1 : 1
    })
    folder.folders.forEach(sort)
  }
  sort(root)
  return root
}
