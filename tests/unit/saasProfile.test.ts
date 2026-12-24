import { describe, expect, it } from 'vitest'
import { NULLABLE_PROFILE_FIELDS, nullableProfileValue, profileFieldForForm, profileFormValues, profilePatch } from '#shared/saas/profile'
import { billingDisplayName } from '#shared/saas/billing'

// Demande Nicolas 2026-12-19 : « garde le vide si la valeur est null »
// (TVA intracommunautaire optionnelle, et même défaut sur les autres
// champs profil nullable : nom facturé, adresse de facturation).
describe('champs profil nullable', () => {
  it('UNIT-SAAS-PROFIL-01: null en base reste vide à l’écran, jamais « null »', () => {
    expect(profileFormValues({ billingCountry: 'DE' }).billingCountry).toBe('FR')
    for (const key of NULLABLE_PROFILE_FIELDS) {
      const form = profileFormValues({ displayName: 'Marie', [key]: null })
      expect(form[key]).toBe('')
    }
    expect(profileFieldForForm(null)).toBe('')
    expect(profileFieldForForm(undefined)).toBe('')
    // Guérison des comptes touchés par l'ancien PATCH (chaîne « null »).
    expect(profileFieldForForm('null')).toBe('')
    expect(profileFieldForForm('FR12345678901')).toBe('FR12345678901')
  })

  it('UNIT-SAAS-PROFIL-02: enregistrer vide reste null côté serveur', () => {
    expect(profilePatch({ billingVatNumber: '' })).toEqual({ billingVatNumber: null })
    expect(profilePatch({ billingVatNumber: null })).toEqual({ billingVatNumber: null })
    expect(profilePatch({ billingName: '  ', billingAddress: 'null' }))
      .toEqual({ billingName: null, billingAddress: null })
    expect(nullableProfileValue('')).toBeNull()
    expect(nullableProfileValue(null)).toBeNull()
  })

  it('UNIT-SAAS-PROFIL-03: valeurs renseignées conservées, autres champs intacts', () => {
    expect(profilePatch({
      displayName: ' Marie ', billingName: ' Studio ', billingAddress: '1 rue des Lilas',
      billingVatNumber: 'FR12345678901', themePreference: 'sombre', email: 'ignore@exemple.fr',
    })).toEqual({
      displayName: 'Marie', billingName: 'Studio', billingAddress: '1 rue des Lilas',
      billingVatNumber: 'FR12345678901', themePreference: 'sombre',
    })
    // displayName null ne devient jamais la chaîne « null ».
    expect(profilePatch({ displayName: null })).toEqual({})
    // Le nom facturé « null » hérité ne part jamais sur une facture.
    expect(billingDisplayName({ billingName: 'null', displayName: 'Marie', email: 'm@exemple.fr' })).toBe('Marie')
  })
})
