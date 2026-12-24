// Champs profil optionnels (nullable en base) : nom facturé, adresse de
// facturation et TVA intracommunautaire. Demande Nicolas 2026-12-19 :
// « garde le vide si la valeur est null » — à l'écran le champ reste
// vide, jamais « null », et enregistrer vide reste null côté serveur.
// La chaîne littérale « null » (produite par l'ancien PATCH qui
// convertissait null en texte) est traitée comme vide pour guérir les
// comptes déjà touchés dès le prochain enregistrement.
import { normalizeTitleSuffix } from './titleSuffix'

export const ADDRESS_FIELDS = ['billingAddress', 'billingAddressLine2', 'billingPostalCode', 'billingCity', 'billingState', 'billingCountry'] as const
export const BILLING_FIELDS = ['billingName', ...ADDRESS_FIELDS, 'billingVatNumber'] as const
export const NULLABLE_PROFILE_FIELDS = BILLING_FIELDS.filter(field => field !== 'billingCountry')
export type NullableProfileField = typeof NULLABLE_PROFILE_FIELDS[number]

function isEmptyProfileValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  const text = String(value).trim()
  return text === '' || text === 'null'
}

/** Valeur à afficher dans le formulaire : vide si null, jamais « null ». */
export function profileFieldForForm(value: unknown): string {
  return isEmptyProfileValue(value) ? '' : String(value)
}

/** Valeur à stocker : null si vide, sinon le texte nettoyé. */
export function nullableProfileValue(value: unknown): string | null {
  return isEmptyProfileValue(value) ? null : String(value).trim()
}

/** Copie du profil prête pour le formulaire (champs nullable vides). */
export function profileFormValues<T extends Record<string, any>>(user: T): T {
  const form: Record<string, any> = { ...user }
  for (const key of NULLABLE_PROFILE_FIELDS) form[key] = profileFieldForForm(user?.[key])
  form.billingCountry = 'FR'
  form.titleSuffix = profileFieldForForm(user?.titleSuffix)
  return form as T
}

/** Patch profil côté serveur : vide enregistré comme null. */
export function profilePatch(body: Record<string, any>): Record<string, any> {
  const patch: Record<string, any> = {}
  if (body.displayName !== undefined && body.displayName !== null)
    patch.displayName = String(body.displayName).trim()
  for (const key of NULLABLE_PROFILE_FIELDS)
    if (body[key] !== undefined) patch[key] = nullableProfileValue(body[key])
  if (body.billingCountry !== undefined) patch.billingCountry = 'FR'
  if (body.themePreference !== undefined) patch.themePreference = body.themePreference
  // Suffixe du titre (SPEC-91) : vide = null (affichage par défaut,
  // sans tiret). La validation caractères/longueur et le droit de
  // plan sont vérifiés par la route API avant ce patch.
  if (body.titleSuffix !== undefined) patch.titleSuffix = normalizeTitleSuffix(body.titleSuffix)
  return patch
}
