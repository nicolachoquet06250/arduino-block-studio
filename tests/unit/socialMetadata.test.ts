import { describe, expect, it } from 'vitest'
import {
  docsSocialMetadata, editorSocialMetadata, escapeHtmlAttribute, injectSocialMetadata,
  notFoundSocialMetadata, renderSocialMetadata, routeForDocsSource, socialImageUrl,
} from '#shared/services/socialMetadata'

const head = '<head><title>Ancien titre</title><!-- SOCIAL_METADATA_START -->' +
  '<meta name="description" content="Ancienne description" />' +
  '<!-- SOCIAL_METADATA_END --></head>'

describe('Open Graph metadata', () => {
  it('UNIT-SOCIAL-01: resolves every document URL and derives unique descriptions from Markdown', () => {
    expect(routeForDocsSource('README.md')).toBe('')
    expect(routeForDocsSource('blocks/README.md')).toBe('blocks')
    expect(routeForDocsSource('technique/architecture.md')).toBe('technique/architecture')
    expect(routeForDocsSource('blocks\\demo.md')).toBe('blocks/demo')
    expect(() => routeForDocsSource('invalid.txt')).toThrow('Invalid documentation')
    const raw = [
      '---', 'titre: "Documentation sur les ports & broches"',
      'mise_a_jour: 2026-10-18', '---',
      '# Ports et broches', '## Contexte', 'Contexte générique.',
      '## Description', 'Le **port USB** permet le [transfert](https://example.com) et le suivi.',
      '## Validation', 'Sans objet.',
    ].join('\n')
    const metadata = docsSocialMetadata('materiel/ports.md', raw)
    expect(metadata.title).toBe('Documentation sur les ports & broches — Arduino Block Studio')
    expect(metadata.description).toBe('Le port USB permet le transfert et le suivi.')
    expect(metadata.url).toBe('https://nicolachoquet06250.github.io/arduino-block-studio/docs/materiel/ports/')
    expect(metadata.type).toBe('article')
    expect(metadata.section).toBe('materiel')
    expect(metadata.modifiedDate).toBe('2026-10-18')
    const index = docsSocialMetadata('README.md', '---\ntitre: "Documentation ArduinoBlock Studio"\n---\n## Contexte\nIndex.')
    expect(index.type).toBe('website')
    expect(index.url).toBe('https://nicolachoquet06250.github.io/arduino-block-studio/docs/')
    expect(index.title).toBe('Documentation ArduinoBlock Studio')
  })

  it('UNIT-SOCIAL-02: embeds complete OG/Twitter tags using the real app logo and safe escaping', () => {
    const editor = editorSocialMetadata()
    const html = injectSocialMetadata(head, editor)
    expect(html).toContain('<title>Arduino Block Studio')
    expect(html).toContain('property="og:site_name"')
    expect(html).toContain('property="og:locale" content="fr_FR"')
    expect(html).toContain('property="og:type" content="website"')
    expect(html).toContain('name="twitter:card" content="summary"')
    expect(html).toContain('property="og:image:width" content="512"')
    expect(html).toContain('property="og:image:height" content="512"')
    expect(html).toContain('name="twitter:image" content="' + socialImageUrl + '"')
    expect(html).toContain('property="og:image" content="' + socialImageUrl + '"')
    expect(html).toContain('rel="canonical" href="' + editor.url + '"')
    expect(html.match(/name="description"/g)).toHaveLength(1)
    const sample = docsSocialMetadata('test.md', '---\ntitre: "A & B"\n---\n## Contexte\nContenu.')
    const nested = injectSocialMetadata(html, sample)
    expect(nested).toContain('property="og:title" content="A &amp; B — Arduino Block Studio"')
    expect(nested.match(/property="og:title"/g)).toHaveLength(1)
    expect(nested).toContain('property="article:section" content="test"')
    expect(escapeHtmlAttribute('<" & ' + String.fromCharCode(39))).toBe('&lt;&quot; &amp; &#39;')
    expect(() => injectSocialMetadata('<head></head>', editor)).toThrow('Missing social metadata')
    expect(renderSocialMetadata(editor)).not.toContain('article:section')
  })

  it('UNIT-SOCIAL-03: prevents an invalid URL from being indexed as the main page', () => {
    const page = injectSocialMetadata(head, notFoundSocialMetadata())
    expect(page).toContain('name="robots" content="noindex, follow"')
    expect(page).not.toContain('rel="canonical"')
    expect(page).toContain('Document introuvable')
    expect(page).toContain('property="og:type" content="website"')
  })
})
