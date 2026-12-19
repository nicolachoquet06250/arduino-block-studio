import { describe, expect, it } from 'vitest'
import {
  LEGAL_PAGES, isLegalSlug, legalHasPlaceholders, legalImageIdsInMarkdown, validateLegalDraft,
} from '#shared/saas/legalPages'
import { canAdmin } from '#shared/saas/permissions'
import { htmlToLegalMarkdown, parseLegalImageDirectives, renderLegalMarkdown } from '~/services/legalMarkdown'
import { sniffLegalImageMime, validateLegalImageUpload } from '../../server/utils/legalImages'

describe('pages légales éditables (SPEC-84)', () => {
  it('UNIT-SAAS-LEGAL-01: capacité legal_pages réservée au propriétaire seul', () => {
    expect(canAdmin('proprietaire', 'legal_pages')).toBe(true)
    for (const role of ['super_admin', 'support', 'finance'] as const)
      expect(canAdmin(role, 'legal_pages')).toBe(false)
    expect(canAdmin(null, 'legal_pages')).toBe(false)
  })

  it('UNIT-SAAS-LEGAL-02: contenu initial = trois brouillons actuels avec placeholders', () => {
    expect(LEGAL_PAGES.map(p => p.slug)).toEqual(['mentions-legales', 'cgv', 'confidentialite'])
    for (const page of LEGAL_PAGES) {
      expect(page.markdown.length).toBeGreaterThan(500)
      expect(legalHasPlaceholders(page.markdown)).toBe(true)
    }
    expect(LEGAL_PAGES[0]!.markdown).toContain('Nicolas Choquet')
    expect(LEGAL_PAGES[1]!.markdown).toContain('L221-28')
    expect(LEGAL_PAGES[2]!.markdown).toContain('CNIL')
    expect(isLegalSlug('cgv')).toBe(true)
    expect(isLegalSlug('autre')).toBe(false)
    expect(legalHasPlaceholders('Texte final validé.')).toBe(false)
  })

  it('UNIT-SAAS-LEGAL-03: validation du brouillon (titre, contenu, taille)', () => {
    expect(validateLegalDraft({ title: 'CGV', subtitle: '', markdown: '## Article' })).toBeNull()
    expect(validateLegalDraft({ title: '', markdown: 'x' })).toMatch(/titre/)
    expect(validateLegalDraft({ title: 'CGV', markdown: '   ' })).toMatch(/vide/)
    expect(validateLegalDraft({ title: 'CGV', markdown: 'x'.repeat(200_001) })).toMatch(/trop long/)
    expect(validateLegalDraft(null)).toMatch(/invalide/)
  })

  it('UNIT-SAAS-LEGAL-04: rendu markdown complet (titres, listes, tableau, citation, code, alignement, surligné, souligné)', () => {
    const html = renderLegalMarkdown([
      '# Titre', '', 'Texte **gras** *italique* ~~barré~~ ++souligné++ ==surligné== `code`.', '',
      '- puce', '- [x] tâche faite', '', '1. un', '2. deux', '',
      '> citation', '', '```js', 'const a = 1', '```', '',
      '| A | B |', '| --- | ---: |', '| 1 | 2 |', '', '---', '',
      '::: centre', 'Centré', ':::', '',
      '[lien externe](https://exemple.fr) et [lien interne](/cgv)',
    ].join('\n'))
    expect(html).toContain('<h1 id="titre">Titre</h1>')
    expect(html).toContain('<strong>gras</strong>')
    expect(html).toContain('<em>italique</em>')
    expect(html).toContain('<del>barré</del>')
    expect(html).toContain('<u>souligné</u>')
    expect(html).toContain('<mark>surligné</mark>')
    expect(html).toContain('<code>code</code>')
    expect(html).toContain('type="checkbox"')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('<pre>')
    expect(html).toContain('<table>')
    expect(html).toContain('<hr>')
    expect(html).toContain('data-align="centre"')
    expect(html).toContain('target="_blank" rel="noopener noreferrer"')
    expect(html).toContain('<a href="/cgv">lien interne</a>')
  })

  it('UNIT-SAAS-LEGAL-05: sanitisation — HTML brut échappé, schémas dangereux refusés, aucune injection', () => {
    const html = renderLegalMarkdown([
      '<script>alert(1)</script>', '',
      '<img src=x onerror="alert(2)">', '',
      '[clic](javascript:alert(3)) [data](data:text/html;base64,PHNjcmlwdD4=)', '',
      '![x](javascript:alert(4)) ![y](data:image/svg+xml;base64,PHN2Zz4=)', '',
      '<iframe src="https://evil.example"></iframe>', '',
      'Texte **sain**.',
    ].join('\n'))
    expect(html).not.toContain('<script')
    expect(html).not.toMatch(/<img[^>]*onerror/) // texte échappé inerte, aucune balise
    expect(html).not.toContain('href="javascript:')
    expect(html).not.toContain('href="data:')
    expect(html).not.toContain('src="javascript:')
    expect(html).not.toContain('src="data:')
    expect(html).not.toContain('<iframe')
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('<strong>sain</strong>')
  })

  it('UNIT-SAAS-LEGAL-06: images locales — directives de placement et extraction des identifiants', () => {
    const html = renderLegalMarkdown('![Logo](/api/legal-images/7 "largeur:50% placement:flottant-droite")')
    expect(html).toContain('src="/api/legal-images/7"')
    expect(html).toContain('legal-img--flottant-droite')
    expect(html).toContain('style="width:50%"')
    expect(html).toContain('alt="Logo"')
    expect(parseLegalImageDirectives('largeur:25% placement:centre Mon titre'))
      .toEqual({ width: '25%', placement: 'centre', title: 'Mon titre' })
    expect(parseLegalImageDirectives('largeur:999% placement:script')).toEqual({ width: null, placement: null, title: 'largeur:999% placement:script' })
    expect(legalImageIdsInMarkdown('![a](/api/legal-images/3) ![b](/api/legal-images/3) ![c](/api/legal-images/9)'))
      .toEqual([3, 9])
  })

  it('UNIT-SAAS-LEGAL-07: upload image — signature binaire, SVG et taille refusés', () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)])
    expect(sniffLegalImageMime(png)).toBe('image/png')
    expect(validateLegalImageUpload('logo.png', png)).toEqual({ mimeType: 'image/png' })
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    expect(validateLegalImageUpload('logo.svg', svg)).toMatchObject({ error: expect.stringMatching(/SVG refusé/) })
    // Extension mensongère : le contenu fait foi.
    expect(validateLegalImageUpload('photo.jpg', png)).toEqual({ mimeType: 'image/png' })
    expect(validateLegalImageUpload('vide.png', Buffer.alloc(0))).toMatchObject({ error: expect.stringMatching(/vide/) })
    const huge = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)])
    expect(validateLegalImageUpload('grosse.png', huge)).toMatchObject({ error: expect.stringMatching(/trop lourde/) })
    expect(sniffLegalImageMime(Buffer.from('GIF89a' + 'x'.repeat(20)))).toBe('image/gif')
    expect(sniffLegalImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2]))).toBe('image/jpeg')
    expect(sniffLegalImageMime(Buffer.from('RIFFxxxxWEBP'))).toBe('image/webp')
  })

  it('UNIT-SAAS-LEGAL-08: aller-retour WYSIWYG — HTML visuel resérialisé en markdown fidèle', () => {
    const root = document.createElement('div')
    root.innerHTML = renderLegalMarkdown([
      '## Article 1', '', 'Texte **gras** et [lien](/cgv).', '',
      '- un', '- deux', '', '> citation', '',
      '| A | B |', '| --- | ---: |', '| 1 | 2 |', '',
      '::: centre', 'Centré', ':::', '',
      '![Logo](/api/legal-images/4 "largeur:50% placement:centre")',
    ].join('\n'))
    const md = htmlToLegalMarkdown(root)
    expect(md).toContain('## Article 1')
    expect(md).toContain('**gras**')
    expect(md).toContain('[lien](/cgv)')
    expect(md).toContain('- un')
    expect(md).toContain('> citation')
    expect(md).toContain('| A | B |')
    expect(md).toContain('::: centre')
    expect(md).toContain('![Logo](/api/legal-images/4 "largeur:50% placement:centre")')
    // Le markdown resérialisé se re-rend à l'identique sur les éléments clés.
    const html2 = renderLegalMarkdown(md)
    expect(html2).toContain('<h2 id="article-1">Article 1</h2>')
    expect(html2).toContain('data-align="centre"')
  })
})

import { canAdminWrite, isReadonlyAdmin, roleFromGroups, ROLE_LABELS } from '#shared/saas/permissions'
describe('Super admin Readonly (SPEC-84)', () => {
  it('UNIT-SAAS-READONLY-01: lecture complète du dashboard, aucune capacité d’écriture', () => {
    const role = 'super_admin_readonly' as const
    expect(isReadonlyAdmin(role)).toBe(true)
    expect(ROLE_LABELS[role]).toBe('Super admin Readonly')
    expect(roleFromGroups(['super-admin-readonly'])).toBe(role)
    for (const cap of ['kpi', 'users', 'support', 'subscriptions', 'plans', 'promo', 'flags', 'audit', 'legal_consult'] as const)
      expect(canAdmin(role, cap), cap).toBe(true)
    for (const cap of ['kpi', 'users', 'support', 'suspend', 'subscriptions', 'refund', 'plans', 'pricing', 'promo', 'flags', 'audit', 'designate_admin', 'legal_pages'] as const)
      expect(canAdminWrite(role, cap), cap).toBe(false)
    expect(canAdmin(role, 'legal_pages')).toBe(false)
    expect(canAdmin(role, 'pricing')).toBe(false)
    expect(canAdmin(role, 'designate_admin')).toBe(false)
  })
})
