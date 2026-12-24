/**
 * Static Open Graph and social sharing metadata for GitHub Pages routes.
 * Bots should not need JavaScript to read this information.
 */
export const siteOrigin = 'https://nicolachoquet06250.github.io'
export const siteBasePath = '/arduino-block-studio/'
export const siteName = 'Arduino Block Studio'
export const socialImageUrl = siteOrigin + siteBasePath + 'icons/icon-512.png'
export const socialImageAlt = 'Logo officiel Arduino Block Studio'
export const editorTitle = 'Arduino Block Studio — Programmation Visuelle Arduino'
export const editorDescription = 'Arduino Block Studio : éditeur visuel de programmes Arduino avec simulation, compilation et transfert USB.'
export const landingTitle = 'ArduinoBlock Studio — Programmez un Arduino sans écrire une ligne de code'
export const landingDescription = 'Assemblez des blocs, ArduinoBlock Studio génère le C++, compile dans votre navigateur et téléverse sur votre Arduino Uno R3. Simulateur, moniteur série et éditeur LED Matrix inclus.'

export interface SocialMetadata {
  title: string
  description: string
  url: string
  type: 'website' | 'article'
  section?: string
  modifiedDate?: string
  robots?: string
}

export function routeForDocsSource(relativePath: string): string {
  const path = relativePath.replace(/\\/g, '/')
  if (!path.endsWith('.md')) throw new Error('Invalid documentation file: ' + path)
  const withoutExtension = path.slice(0, -3)
  if (withoutExtension === 'README') return ''
  return withoutExtension.endsWith('/README')
    ? withoutExtension.slice(0, -7)
    : withoutExtension
}

export function editorSocialMetadata(): SocialMetadata {
  return {
    title: editorTitle,
    description: editorDescription,
    url: siteOrigin + siteBasePath + 'editor/',
    type: 'website',
  }
}

export function landingSocialMetadata(): SocialMetadata {
  return {
    title: landingTitle,
    description: landingDescription,
    url: siteOrigin + siteBasePath,
    type: 'website',
  }
}

function frontmatterProperty(raw: string, name: string): string | undefined {
  const frontmatter = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? ''
  const value = frontmatter.split(/\r?\n/).find(line => line.startsWith(name + ':'))
    ?.slice(name.length + 1).trim()
  return value?.replace(/^["']|["']$/g, '') || undefined
}

function plainText(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\x60*_~#>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function sectionSummary(raw: string, heading: string): string | undefined {
  const matcher = new RegExp('^## ' + heading + '[ \t]*\\r?\\n', 'm')
  const match = matcher.exec(raw)
  if (!match) return undefined
  const start = match.index + match[0].length
  const nextHeading = raw.indexOf('\n## ', start)
  const section = raw.slice(start, nextHeading === -1 ? undefined : nextHeading)
  const text = section.replace(/^#{1,6} .+$/gm, '').split(/\r?\n\s*\r?\n/)
    .map(paragraph => paragraph.trim())
    .find(paragraph => paragraph && paragraph.charCodeAt(0) !== 96 &&
      !paragraph.startsWith('|') && !paragraph.startsWith('- ') &&
      !paragraph.startsWith('!['))
  return text ? plainText(text).slice(0, 190) : undefined
}

export function docsSocialMetadata(relativePath: string, raw: string): SocialMetadata {
  const route = routeForDocsSource(relativePath)
  const title = frontmatterProperty(raw, 'titre') ??
    raw.match(/^# (.+)$/m)?.[1] ?? 'Documentation'
  const description = frontmatterProperty(raw, 'description') ??
    sectionSummary(raw, 'Description') ??
    sectionSummary(raw, 'Contexte') ??
    'Documentation et guides Arduino Block Studio.'
  const modifiedDate = frontmatterProperty(raw, 'mise_a_jour')
  const section = route.split('/')[0]
  return {
    title: title.includes('Arduino Block Studio') || title.includes('ArduinoBlock Studio')
      ? title : title + ' — Arduino Block Studio',
    description,
    url: siteOrigin + siteBasePath + 'docs/' + (route ? route + '/' : ''),
    type: route ? 'article' : 'website',
    ...(route ? { section: section || 'Documentation' } : {}),
    ...(modifiedDate && /^\d{4}-\d{2}-\d{2}$/.test(modifiedDate) && route
      ? { modifiedDate } : {}),
  }
}

export function notFoundSocialMetadata(): SocialMetadata {
  return {
    title: 'Document introuvable — Arduino Block Studio',
    description: 'Cette page de documentation est introuvable.',
    url: siteOrigin + siteBasePath + '404.html',
    type: 'website',
    robots: 'noindex, follow',
  }
}

export function escapeHtmlAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;')
}

export function renderSocialMetadata(meta: SocialMetadata): string {
  const esc = escapeHtmlAttribute
  const tag = (name: string, value: string, property = false) =>
    '    <meta ' + (property ? 'property' : 'name') + '="' + name +
    '" content="' + esc(value) + '" />'
  const lines = [
    tag('description', meta.description),
    ...(meta.robots ? [tag('robots', meta.robots)] : []),
    ...(meta.robots?.includes('noindex') ? [] :
      ['    <link rel="canonical" href="' + esc(meta.url) + '" />']),
    tag('og:type', meta.type, true),
    tag('og:site_name', siteName, true),
    tag('og:locale', 'fr_FR', true),
    tag('og:title', meta.title, true),
    tag('og:description', meta.description, true),
    tag('og:url', meta.url, true),
    tag('og:image', socialImageUrl, true),
    tag('og:image:secure_url', socialImageUrl, true),
    tag('og:image:type', 'image/png', true),
    tag('og:image:width', '512', true),
    tag('og:image:height', '512', true),
    tag('og:image:alt', socialImageAlt, true),
    ...(meta.type === 'article' && meta.section ? [tag('article:section', meta.section, true)] : []),
    ...(meta.type === 'article' && meta.modifiedDate
      ? [tag('article:modified_time', meta.modifiedDate, true)] : []),
    tag('twitter:card', 'summary'),
    tag('twitter:title', meta.title),
    tag('twitter:description', meta.description),
    tag('twitter:image', socialImageUrl),
    tag('twitter:image:alt', socialImageAlt),
  ]
  return lines.join('\n')
}

/** Update only the social head section and the native browser title. */
export function injectSocialMetadata(html: string, meta: SocialMetadata): string {
  const begin = '<!-- SOCIAL_METADATA_START -->'
  const end = '<!-- SOCIAL_METADATA_END -->'
  const start = html.indexOf(begin)
  const finish = html.indexOf(end, start + begin.length)
  if (start < 0 || finish < 0) throw new Error('Missing social metadata markers in index.html')
  const updated = html.slice(0, start) + begin + '\n' + renderSocialMetadata(meta) +
    '\n    ' + html.slice(finish)
  return updated.replace(/<title>[^<]*<\/title>/,
    '<title>' + escapeHtmlAttribute(meta.title) + '</title>')
}
