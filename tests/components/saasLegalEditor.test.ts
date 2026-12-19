import './nuxtAutoImport'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import LegalMarkdownEditor from '~/components/saas/LegalMarkdownEditor.vue'

const images = [{ id: 3, filename: 'logo.png', mimeType: 'image/png', sizeBytes: 2048, altText: 'Logo', url: '/api/legal-images/3', usage: { published: [], draft: ['cgv'] } }]

describe('éditeur markdown pages légales (SPEC-84)', () => {
  it('COMP-SAAS-LEGAL-01: markdown et aperçu interprété côte à côte, synchronisés pendant la saisie', async () => {
    const wrapper = mount(LegalMarkdownEditor, {
      props: { modelValue: '## Article\n\nTexte **gras**.', images, label: 'CGV / CGU' },
    })
    await nextTick()
    // Vue par défaut : édition textuelle + aperçu côte à côte.
    const textarea = wrapper.get('textarea')
    expect(textarea.element.value).toContain('## Article')
    const preview = wrapper.get('article.legal-article')
    expect(preview.html()).toContain('<h2 id="article">Article</h2>')
    expect(preview.html()).toContain('<strong>gras</strong>')
    // Saisie markdown -> émission + aperçu resynchronisé (même rendu client).
    await textarea.setValue('## Modifié\n\n<script>alert(1)</script>')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['## Modifié\n\n<script>alert(1)</script>'])
    await wrapper.setProps({ modelValue: '## Modifié\n\n<script>alert(1)</script>' })
    await nextTick()
    const preview2 = wrapper.get('article.legal-article')
    expect(preview2.html()).toContain('<h2 id="modifie">Modifié</h2>')
    expect(preview2.html()).not.toContain('<script')
    expect(preview2.html()).toContain('&lt;script&gt;')
  })

  it('COMP-SAAS-LEGAL-02: barre d’outils complète — titres, gras, listes, tableau, citation, alignement, lien', async () => {
    const wrapper = mount(LegalMarkdownEditor, {
      props: { modelValue: 'Bonjour le monde', images, label: 'Mentions légales' },
    })
    await nextTick()
    for (const label of ['Gras', 'Italique', 'Barré', 'Souligné', 'Surligné', 'Code en ligne',
      'Liste à puces', 'Liste numérotée', 'Liste de tâches', 'Citation', 'Bloc de code', 'Tableau',
      'Séparateur horizontal', 'Aligner à gauche', 'Centrer', 'Aligner à droite', 'Justifier',
      'Insérer un lien', 'Téléverser une image', 'Images locales', 'Image par URL', 'Annuler', 'Rétablir'])
      expect(wrapper.find(`button[aria-label="${label}"]`).exists(), label).toBe(true)
    // Gras sur sélection.
    const textarea = wrapper.get('textarea')
    ;(textarea.element as HTMLTextAreaElement).setSelectionRange(0, 7)
    await wrapper.get('button[aria-label="Gras"]').trigger('click')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['**Bonjour** le monde'])
    // Tableau inséré en markdown.
    await wrapper.setProps({ modelValue: 'Bonjour' })
    await wrapper.get('button[aria-label="Tableau"]').trigger('click')
    await nextTick()
    expect(String(wrapper.emitted('update:modelValue')?.at(-1)?.[0])).toContain('| Colonne 1 |')
    // Alignement centre en bloc :::.
    await wrapper.setProps({ modelValue: 'Centré' })
    ;(wrapper.get('textarea').element as HTMLTextAreaElement).setSelectionRange(0, 6)
    await wrapper.get('button[aria-label="Centrer"]').trigger('click')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['::: centre\nCentré\n:::'])
  })

  it('COMP-SAAS-LEGAL-03: images locales — galerie, placement, upload émis, suppression émise', async () => {
    const wrapper = mount(LegalMarkdownEditor, {
      props: { modelValue: 'Texte', images, label: 'Confidentialité' },
    })
    await nextTick()
    await wrapper.get('button[aria-label="Images locales"]').trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('logo.png')
    expect(wrapper.text()).toContain('brouillon (cgv)')
    const placer = wrapper.findAll('button').find(b => b.text() === 'Placer')!
    await placer.trigger('click')
    await nextTick()
    expect(String(wrapper.emitted('update:modelValue')?.at(-1)?.[0]))
      .toContain('![Logo](/api/legal-images/3 "placement:centre")')
    // Upload via le champ fichier.
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'photo.png', { type: 'image/png' })
    const input = wrapper.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    expect(wrapper.emitted('upload')?.at(-1)).toEqual([file])
    // Suppression émise vers le panneau (confirmation + API là-bas).
    await wrapper.get('button[aria-label="Images locales"]').trigger('click')
    await nextTick()
    const supprimer = wrapper.findAll('button').find(b => b.text() === 'Supprimer')!
    await supprimer.trigger('click')
    expect(wrapper.emitted('delete-image')?.at(-1)).toEqual([images[0]])
  })

  it('COMP-SAAS-LEGAL-04: mode visuel WYSIWYG éditable et aperçu plein écran', async () => {
    const wrapper = mount(LegalMarkdownEditor, {
      props: { modelValue: '## Titre\n\nParagraphe.', images: [], label: 'CGV / CGU' },
    })
    await nextTick()
    const visuel = wrapper.findAll('button[role="tab"]').find(b => b.text().includes('Visuel'))!
    await visuel.trigger('click')
    await nextTick()
    const editable = wrapper.get('[contenteditable="true"]')
    expect(editable.html()).toContain('<h2 id="titre">Titre</h2>')
    editable.element.innerHTML = '<h2>Titre</h2><p>Paragraphe <strong>modifié</strong>.</p>'
    await editable.trigger('input')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['## Titre\n\nParagraphe **modifié**.\n'])
    const apercu = wrapper.findAll('button[role="tab"]').find(b => b.text().includes('Aperçu plein'))!
    await apercu.trigger('click')
    await nextTick()
    expect(wrapper.get('article.legal-article').html()).toContain('Paragraphe.')
  })
})

describe('éditeur markdown — couverture des outils', () => {
  it('COMP-SAAS-LEGAL-05: chaque outil markdown et visuel, panneaux lien et image URL', async () => {
    const exec = vi.fn(() => true)
    ;(document as any).execCommand = exec
    const wrapper = mount(LegalMarkdownEditor, {
      props: { modelValue: 'Bonjour le monde', images, label: 'CGV / CGU' },
    })
    await nextTick()
    const labels = ['Gras', 'Italique', 'Barré', 'Souligné', 'Surligné', 'Code en ligne',
      'Liste à puces', 'Liste numérotée', 'Liste de tâches', 'Citation', 'Bloc de code', 'Tableau',
      'Séparateur horizontal', 'Aligner à gauche', 'Centrer', 'Aligner à droite', 'Justifier',
      'Effacer la mise en forme', 'Annuler', 'Rétablir']
    for (const label of labels) {
      await wrapper.setProps({ modelValue: 'Bonjour le monde' })
      ;(wrapper.get('textarea').element as HTMLTextAreaElement).setSelectionRange(0, 7)
      await wrapper.get(`button[aria-label="${label}"]`).trigger('click')
      await nextTick()
    }
    // Style titre via le sélecteur.
    await wrapper.setProps({ modelValue: 'Titre' })
    await wrapper.get('select[aria-label="Style de paragraphe"]').setValue('titre-2')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['## Titre'])
    await wrapper.setProps({ modelValue: '## Titre' })
    await wrapper.get('select[aria-label="Style de paragraphe"]').setValue('paragraphe')
    await nextTick()
    // Panneau lien.
    await wrapper.setProps({ modelValue: 'Voir ici' })
    ;(wrapper.get('textarea').element as HTMLTextAreaElement).setSelectionRange(5, 8)
    await wrapper.get('button[aria-label="Insérer un lien"]').trigger('click')
    await nextTick()
    const linkInputs = wrapper.findAll('form input')
    await linkInputs[0]!.setValue('https://exemple.fr')
    await wrapper.get('form').trigger('submit')
    await nextTick()
    expect(String(wrapper.emitted('update:modelValue')?.at(-1)?.[0])).toContain('[ici](https://exemple.fr)')
    // Panneau image par URL avec largeur et placement.
    await wrapper.setProps({ modelValue: 'Texte' })
    await wrapper.get('button[aria-label="Image par URL"]').trigger('click')
    await nextTick()
    const imgInputs = wrapper.findAll('form input')
    await imgInputs[0]!.setValue('https://exemple.fr/logo.png')
    await imgInputs[1]!.setValue('Logo')
    const selects = wrapper.findAll('form select')
    await selects[0]!.setValue('50')
    await selects[1]!.setValue('flottant-gauche')
    await wrapper.get('form').trigger('submit')
    await nextTick()
    expect(String(wrapper.emitted('update:modelValue')?.at(-1)?.[0]))
      .toContain('![Logo](https://exemple.fr/logo.png "largeur:50% placement:flottant-gauche")')
    // Mode visuel : chaque outil passe par execCommand (mock jsdom).
    const visuel = wrapper.findAll('button[role="tab"]').find(b => b.text().includes('Visuel'))!
    await visuel.trigger('click')
    await nextTick()
    for (const label of labels) {
      await wrapper.get(`button[aria-label="${label}"]`).trigger('click')
      await nextTick()
    }
    await wrapper.get('select[aria-label="Style de paragraphe"]').setValue('titre-3')
    await nextTick()
    expect(exec).toHaveBeenCalledWith('bold', false, undefined)
    expect(exec).toHaveBeenCalledWith('formatBlock', false, 'h3')
    // Lien et image en mode visuel.
    await wrapper.get('button[aria-label="Insérer un lien"]').trigger('click')
    await nextTick()
    await wrapper.findAll('form input')[0]!.setValue('https://exemple.fr')
    await wrapper.findAll('form input')[1]!.setValue('Exemple')
    await wrapper.get('form').trigger('submit')
    await nextTick()
    await wrapper.get('button[aria-label="Images locales"]').trigger('click')
    await nextTick()
    const placer = wrapper.findAll('button').find(b => b.text() === 'Placer')!
    await placer.trigger('click')
    await nextTick()
    expect(exec.mock.calls.some(c => c[0] === 'insertHTML')).toBe(true)
  })
})
