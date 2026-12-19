// Rendu markdown des pages légales (SPEC-84) : même moteur pour l'aperçu
// de l'éditeur propriétaire et les pages client, dans le thème du site.
//
// Sécurité : le HTML brut écrit dans le markdown est ÉCHAPPÉ (jamais
// interprété), seuls les tags générés par marked sortent ; liens et images
// filtrés par schéma ; DOMPurify en défense en profondeur côté navigateur.
// Le rendu est donc sûr aussi en SSR (pas de window requis).
import { Marked } from 'marked'
import DOMPurify from 'dompurify'

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const LEGAL_ALIGNMENTS = ['gauche', 'centre', 'droite', 'justifie'] as const
export type LegalAlignment = typeof LEGAL_ALIGNMENTS[number]

function safeUrl(href: string, kind: 'link' | 'image'): string | null {
  const url = String(href ?? '').trim()
  if (!url) return null
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url
  if (url.startsWith('/') && !url.startsWith('//')) return url
  if (url.startsWith('#')) return kind === 'link' ? url : null
  // Relatif simple sans schéma (ex. page, ../page) : aucun deux-points avant
  // le premier slash, sinon c'est un schéma déguisé (javascript:, data:…).
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith('//')) return url
  return null
}

// Placement d'image encodé dans le titre markdown :
// ![alt](/api/legal-images/3 "largeur:50% placement:centre")
// largeur : 25|50|75|100 ; placement : gauche|centre|droite|pleine-largeur|
// flottant-gauche|flottant-droite. Toute autre directive est ignorée.
export function parseLegalImageDirectives(title: string | null | undefined) {
  const out: { width: string | null, placement: string | null, title: string } = { width: null, placement: null, title: '' }
  const rest: string[] = []
  for (const word of String(title ?? '').split(/\s+/).filter(Boolean)) {
    const w = word.match(/^largeur:(25|50|75|100)%?$/)
    const p = word.match(/^placement:(gauche|centre|droite|pleine-largeur|flottant-gauche|flottant-droite)$/)
    if (w) out.width = `${w[1]}%`
    else if (p) out.placement = p[1]!
    else rest.push(word)
  }
  out.title = rest.join(' ')
  return out
}

const headingSlug = (text: string) => text.toLocaleLowerCase('fr').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-') || 'section'

function createLegalMarked(): Marked {
  const seenHeadings = new Map<string, number>()
  const md = new Marked({ gfm: true, breaks: true })
  md.use({
    extensions: [
      {
        name: 'legalAlign', level: 'block',
        start(src: string) { const m = src.match(/^:::/m); return m ? m.index : undefined },
        tokenizer(src: string) {
          const m = /^:::\s*(gauche|centre|droite|justifie)\s*\n([\s\S]*?)\n:::[ \t]*(?:\n|$)/.exec(src)
          if (!m) return undefined
          return { type: 'legalAlign', raw: m[0], align: m[1], tokens: (this as any).lexer.blockTokens(m[2]!.trim()) } as any
        },
        renderer(token: any) {
          return `<div class="legal-align legal-align--${token.align}" data-align="${token.align}">${(this as any).parser.parse(token.tokens)}</div>\n`
        },
      },
      {
        name: 'legalHighlight', level: 'inline',
        start(src: string) { const i = src.indexOf('=='); return i < 0 ? undefined : i },
        tokenizer(src: string) {
          const m = /^==([^=\n]+)==/.exec(src)
          if (!m) return undefined
          return { type: 'legalHighlight', raw: m[0], tokens: (this as any).lexer.inlineTokens(m[1]) } as any
        },
        renderer(token: any) { return `<mark>${(this as any).parser.parseInline(token.tokens)}</mark>` },
      },
      {
        name: 'legalUnderline', level: 'inline',
        start(src: string) { const i = src.indexOf('++'); return i < 0 ? undefined : i },
        tokenizer(src: string) {
          const m = /^\+\+([^+\n]+)\+\+/.exec(src)
          if (!m) return undefined
          return { type: 'legalUnderline', raw: m[0], tokens: (this as any).lexer.inlineTokens(m[1]) } as any
        },
        renderer(token: any) { return `<u>${(this as any).parser.parseInline(token.tokens)}</u>` },
      },
    ],
    renderer: {
      html({ text }: any) { return escapeHtml(String(text)) },
      heading({ tokens, depth }: any) {
        const inner = (this as any).parser.parseInline(tokens)
        const plain = inner.replace(/<[^>]+>/g, '')
        let id = headingSlug(plain)
        const n = seenHeadings.get(id) ?? 0
        seenHeadings.set(id, n + 1)
        if (n) id = `${id}-${n}`
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`
      },
      link({ href, title, tokens }: any) {
        const inner = (this as any).parser.parseInline(tokens)
        const url = safeUrl(href, 'link')
        if (!url) return inner
        const external = /^https?:\/\//i.test(url)
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : ''
        const titleAttr = title ? ` title="${escapeHtml(String(title))}"` : ''
        return `<a href="${escapeHtml(url)}"${titleAttr}${attrs}>${inner}</a>`
      },
      image({ href, title, text }: any) {
        const url = safeUrl(href, 'image')
        if (!url) return escapeHtml(String(text ?? ''))
        const d = parseLegalImageDirectives(title)
        const classes = ['legal-img']
        if (d.placement) classes.push(`legal-img--${d.placement}`)
        const style = d.width ? ` style="width:${d.width}"` : ''
        const titleAttr = d.title ? ` title="${escapeHtml(d.title)}"` : ''
        return `<img class="${classes.join(' ')}" src="${escapeHtml(url)}" alt="${escapeHtml(String(text ?? ''))}"${titleAttr}${style} loading="lazy" decoding="async">`
      },
    } as any,
  })
  return md
}

export function renderLegalMarkdown(markdown: string): string {
  const html = createLegalMarked().parse(String(markdown ?? ''), { async: false }) as string
  // Défense en profondeur navigateur : liste blanche stricte. En SSR le HTML
  // brut est déjà échappé et les URL filtrées ci-dessus.
  if (typeof window !== 'undefined' && DOMPurify?.sanitize) {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'strong', 'em', 'del', 's',
        'u', 'mark', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'input', 'a', 'img', 'table',
        'thead', 'tbody', 'tr', 'th', 'td', 'div', 'span', 'sup', 'sub'],
      ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'src', 'alt', 'class', 'id', 'style',
        'data-align', 'align', 'type', 'checked', 'disabled', 'loading', 'decoding', 'start'],
    })
  }
  return html
}

// ---------- Sérialisation WYSIWYG (contenteditable) -> markdown ----------
const inlineMd = (node: Node): string => {
  let out = ''
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) { out += (child.textContent ?? '').replace(/\s+/g, ' '); return }
    if (child.nodeType !== 1) return
    const el = child as HTMLElement
    const inner = inlineMd(el)
    switch (el.tagName.toLowerCase()) {
      case 'strong': case 'b': out += inner.trim() ? `**${inner.trim()}**` : inner; break
      case 'em': case 'i': out += inner.trim() ? `*${inner.trim()}*` : inner; break
      case 'del': case 's': case 'strike': out += inner.trim() ? `~~${inner.trim()}~~` : inner; break
      case 'u': out += inner.trim() ? `++${inner.trim()}++` : inner; break
      case 'mark': out += inner.trim() ? `==${inner.trim()}==` : inner; break
      case 'code': out += `\`${(el.textContent ?? '').replace(/`/g, '')}\``; break
      case 'br': out += '\n'; break
      case 'a': {
        const href = el.getAttribute('href') ?? ''
        out += href && safeUrl(href, 'link') ? `[${inner.trim() || href}](${href})` : inner
        break
      }
      case 'img': out += imageMd(el); break
      case 'span': {
        const style = el.getAttribute('style') ?? ''
        if (/background(-color)?:/.test(style) && inner.trim()) out += `==${inner.trim()}==`
        else if (/text-decoration:[^;]*underline/.test(style) && inner.trim()) out += `++${inner.trim()}++`
        else if (/font-weight:\s*(bold|[6-9]00)/.test(style) && inner.trim()) out += `**${inner.trim()}**`
        else if (/font-style:\s*italic/.test(style) && inner.trim()) out += `*${inner.trim()}*`
        else out += inner
        break
      }
      default: out += inner
    }
  })
  return out
}

function imageMd(el: HTMLElement): string {
  const src = el.getAttribute('src') ?? ''
  if (!safeUrl(src, 'image')) return ''
  const alt = (el.getAttribute('alt') ?? '').replace(/[\[\]]/g, '')
  const directives: string[] = []
  const width = (el.getAttribute('style') ?? '').match(/width:\s*(25|50|75|100)%/)
  if (width) directives.push(`largeur:${width[1]}%`)
  const placement = [...el.classList].find(c => c.startsWith('legal-img--'))?.slice('legal-img--'.length)
  if (placement) directives.push(`placement:${placement}`)
  const title = el.getAttribute('title') ?? ''
  const all = [...directives, title].filter(Boolean).join(' ')
  return `![${alt}](${src}${all ? ` "${all.replace(/"/g, '')}"` : ''})`
}

const listMd = (el: HTMLElement, depth = 0): string => {
  const ordered = el.tagName.toLowerCase() === 'ol'
  const lines: string[] = []
  let n = Number(el.getAttribute('start') ?? 1) || 1
  el.querySelectorAll(':scope > li').forEach((li) => {
    const clone = li.cloneNode(true) as HTMLElement
    clone.querySelectorAll('ul, ol').forEach(sub => sub.remove())
    const checkbox = clone.querySelector('input[type="checkbox"]') as HTMLInputElement | null
    let text = inlineMd(clone).trim()
    if (checkbox) text = `[${checkbox.checked || checkbox.hasAttribute('checked') ? 'x' : ' '}] ${text}`
    lines.push(`${'  '.repeat(depth)}${ordered ? `${n++}.` : '-'} ${text}`)
    li.querySelectorAll(':scope > ul, :scope > ol').forEach((sub) => {
      lines.push(listMd(sub as HTMLElement, depth + 1))
    })
  })
  return lines.join('\n')
}

const tableMd = (el: HTMLElement): string => {
  const rows = [...el.querySelectorAll('tr')].map(tr =>
    [...tr.querySelectorAll('th, td')].map(cell => inlineMd(cell).trim().replace(/\|/g, '\\|')))
  if (!rows.length) return ''
  const aligns = [...el.querySelectorAll('tr:first-child th, tr:first-child td')].map((cell) => {
    const a = (cell as HTMLElement).getAttribute('align')
      ?? ((cell as HTMLElement).getAttribute('style') ?? '').match(/text-align:\s*(left|center|right)/)?.[1]
    return a === 'center' ? ':---:' : a === 'right' ? '---:' : '---'
  })
  const head = rows[0]!
  const body = rows.slice(1)
  return [`| ${head.join(' | ')} |`, `| ${aligns.join(' | ')} |`,
    ...body.map(r => `| ${r.join(' | ')} |`)].join('\n')
}

function blockMd(node: Node): string[] {
  const blocks: string[] = []
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      const text = (child.textContent ?? '').trim()
      if (text) blocks.push(text)
      return
    }
    if (child.nodeType !== 1) return
    const el = child as HTMLElement
    const tag = el.tagName.toLowerCase()
    if (/^h[1-6]$/.test(tag)) blocks.push(`${'#'.repeat(Number(tag[1]))} ${inlineMd(el).trim()}`)
    else if (tag === 'p') {
      const align = (el.getAttribute('style') ?? '').match(/text-align:\s*(left|center|right|justify)/)?.[1]
        ?? el.getAttribute('align')
      const text = inlineMd(el).trim()
      if (!text) return
      const map: Record<string, string> = { left: 'gauche', center: 'centre', right: 'droite', justify: 'justifie' }
      blocks.push(align && map[align] && align !== 'left' ? `::: ${map[align]}\n${text}\n:::` : text)
    }
    else if (tag === 'div' && el.dataset.align) {
      const inner = blockMd(el).join('\n\n')
      blocks.push(el.dataset.align === 'gauche' ? inner : `::: ${el.dataset.align}\n${inner}\n:::`)
    }
    else if (tag === 'blockquote') {
      const inner = blockMd(el).join('\n\n') || inlineMd(el).trim()
      blocks.push(inner.split('\n').map(l => `> ${l}`).join('\n'))
    }
    else if (tag === 'pre') {
      const lang = (el.querySelector('code')?.className ?? '').match(/language-([\w-]+)/)?.[1] ?? ''
      blocks.push(`\`\`\`${lang}\n${(el.textContent ?? '').replace(/\n$/, '')}\n\`\`\``)
    }
    else if (tag === 'ul' || tag === 'ol') blocks.push(listMd(el))
    else if (tag === 'table') { const t = tableMd(el); if (t) blocks.push(t) }
    else if (tag === 'hr') blocks.push('---')
    else if (tag === 'img') { const i = imageMd(el); if (i) blocks.push(i) }
    else if (tag === 'div' || tag === 'section' || tag === 'article') blocks.push(...blockMd(el))
    else {
      const text = inlineMd(el).trim()
      if (text) blocks.push(text)
    }
  })
  return blocks.filter(b => b.trim())
}

export function htmlToLegalMarkdown(root: HTMLElement): string {
  return blockMd(root).join('\n\n').trim() + '\n'
}
