import { marked } from 'marked'
import DOMPurify from 'dompurify'
import type { DocsEntry } from './docsCatalog'
import { resolveDocsLink } from './docsCatalog'

function headingId(text: string): string {
  return text.toLocaleLowerCase('fr').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim().replace(/\s+/g, '-')
}

/** Render GFM (including tables and code fences), sanitize HTML, then resolve source links. */
export function renderDocsMarkdown(entry: DocsEntry): string {
  const parsed = marked.parse(entry.content, { gfm: true, breaks: false, async: false })
  const sanitized = DOMPurify.sanitize(parsed, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
  })
  const template = document.createElement('template')
  template.innerHTML = sanitized
  const seenIds = new Set<string>()
  template.content.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(heading => {
    let id = headingId(heading.textContent ?? '') || 'section'
    const base = id
    let n = 1
    while (seenIds.has(id)) id = base + '-' + n++
    seenIds.add(id)
    heading.id = id
  })
  template.content.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link => {
    const url = resolveDocsLink(entry, link.getAttribute('href') ?? '')
    if (!url) {
      link.removeAttribute('href')
      return
    }
    link.setAttribute('href', url)
    if (/^https?:\/\//.test(url)) {
      link.setAttribute('target', '_blank')
      link.setAttribute('rel', 'noopener noreferrer')
    }
  })
  template.content.querySelectorAll<HTMLImageElement>('img[src]').forEach(image => {
    const url = resolveDocsLink(entry, image.getAttribute('src') ?? '', true)
    if (url) {
      image.setAttribute('src', url)
      image.loading = 'lazy'
      image.decoding = 'async'
    } else {
      image.remove()
    }
  })
  return template.innerHTML
}
