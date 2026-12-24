import { describe, expect, it } from 'vitest'
import {
  brandFooterTitle, brandHeaderLine, brandHeaderTitle, effectiveTitleSuffix,
  normalizeTitleSuffix, planAllowsTitleSuffix, validateTitleSuffix, TITLE_SUFFIX_MAX_LENGTH,
} from '#shared/saas/titleSuffix'
import { profileFormValues, profilePatch } from '#shared/saas/profile'
import { planFeatureLines, SAAS_PLANS } from '#shared/saas/plans'

// Suffixe du titre (SPEC-91, demande Nicolas 2026-12-20) : plan
// Classe & Pro, « - ICARE » dans le header, « ICARE » dans le footer,
// aucun tiret si aucun suffixe n'est défini.
describe('suffixe du titre Classe & Pro', () => {
  it('UNIT-SAAS-SUFFIXE-01: sans suffixe, header sans tiret et footer par défaut', () => {
    expect(brandHeaderLine(null)).toBe('Arduino Block')
    expect(brandHeaderLine(undefined)).toBe('Arduino Block')
    expect(brandHeaderLine('')).toBe('Arduino Block')
    expect(brandHeaderTitle(null, 'Studio')).toBe('Arduino Block Studio')
    expect(brandHeaderTitle(null, 'Doc')).toBe('Arduino Block Doc')
    expect(brandFooterTitle(null)).toBe('Arduino Block Studio')
    expect(normalizeTitleSuffix('   ')).toBeNull()
    expect(normalizeTitleSuffix(null)).toBeNull()
  })

  it('UNIT-SAAS-SUFFIXE-02: avec suffixe ICARE, tiret dans le header, sans tiret dans le footer', () => {
    expect(brandHeaderLine('ICARE')).toBe('Arduino Block - ICARE')
    expect(brandHeaderTitle('ICARE', 'Studio')).toBe('Arduino Block - ICARE Studio')
    expect(brandHeaderTitle('ICARE', 'Doc')).toBe('Arduino Block - ICARE Doc')
    expect(brandFooterTitle('ICARE')).toBe('Arduino Block ICARE Studio')
  })

  it('UNIT-SAAS-SUFFIXE-03: normalisation et validation longueur/caractères', () => {
    expect(normalizeTitleSuffix('  -  Lycée   Saint-Exupéry ')).toBe('Lycée Saint-Exupéry')
    expect(validateTitleSuffix('ICARE')).toEqual({ ok: true, value: 'ICARE' })
    expect(validateTitleSuffix('')).toEqual({ ok: true, value: null })
    expect(validateTitleSuffix('A'.repeat(TITLE_SUFFIX_MAX_LENGTH)).ok).toBe(true)
    expect(validateTitleSuffix('A'.repeat(TITLE_SUFFIX_MAX_LENGTH + 1)).ok).toBe(false)
    for (const invalid of ['<script>', 'https://exemple.fr', 'ICARE 🚀', 'a/b', 'a_b'])
      expect(validateTitleSuffix(invalid).ok, invalid).toBe(false)
    expect(validateTitleSuffix("École d'été & Cie").ok).toBe(true)
    // Sauts de ligne et tabulations : réduits en espace simple.
    expect(normalizeTitleSuffix('a\nb\tc')).toBe('a b c')
  })

  it('UNIT-SAAS-SUFFIXE-04: droit réservé Classe & Pro et propriétaire, jamais Découverte/Maker', () => {
    expect(planAllowsTitleSuffix('classe_pro')).toBe(true)
    expect(planAllowsTitleSuffix('decouverte', true)).toBe(true)
    expect(planAllowsTitleSuffix('maker')).toBe(false)
    expect(planAllowsTitleSuffix('decouverte')).toBe(false)
    expect(planAllowsTitleSuffix(null)).toBe(false)
    // Suffixe stocké mais plan redescendu : plus affiché.
    expect(effectiveTitleSuffix('ICARE', 'classe_pro')).toBe('ICARE')
    expect(effectiveTitleSuffix('ICARE', 'maker')).toBeNull()
    expect(effectiveTitleSuffix('ICARE', 'decouverte')).toBeNull()
    expect(effectiveTitleSuffix('ICARE', 'decouverte', true)).toBe('ICARE')
    expect(effectiveTitleSuffix(null, 'classe_pro')).toBeNull()
    const [decouverte, maker, classe] = SAAS_PLANS.map(planFeatureLines)
    expect(classe!.included).toContain('Suffixe personnalisé du titre')
    expect(maker!.excluded).toContain('Suffixe personnalisé du titre')
    expect(decouverte!.excluded).toContain('Suffixe personnalisé du titre')
  })

  it('UNIT-SAAS-SUFFIXE-05: persistance profil, vide enregistré null, formulaire vide si null', () => {
    expect(profilePatch({ titleSuffix: ' ICARE ' })).toEqual({ titleSuffix: 'ICARE' })
    expect(profilePatch({ titleSuffix: '' })).toEqual({ titleSuffix: null })
    expect(profilePatch({ titleSuffix: null })).toEqual({ titleSuffix: null })
    expect(profilePatch({ displayName: 'Marie' })).toEqual({ displayName: 'Marie' })
    expect(profileFormValues({ displayName: 'Marie', titleSuffix: null }).titleSuffix).toBe('')
    expect(profileFormValues({ displayName: 'Marie', titleSuffix: 'ICARE' }).titleSuffix).toBe('ICARE')
  })
})
