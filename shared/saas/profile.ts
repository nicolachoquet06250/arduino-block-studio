// Champs profil optionnels (nullable en base) : nom facturé, adresse de
// facturation et TVA intracommunautaire. Demande Nicolas 2026-12-19 :
// « garde le vide si la valeur est null » — à l'écran le champ reste
// vide, jamais « null », et enregistrer vide reste null côté serveur.
// La chaîne littérale « null » (produite par l'ancien PATCH qui
// convertissait null en texte) est traitée comme vide pour guérir les
// comptes déjà touchés dès le prochain enregistrement.
import { normalizeTitleSuffix } from './titleSuffix'

// ISO 3166-1 alpha-2, partagé entre le sélecteur et la validation serveur.
export const BILLING_COUNTRIES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
export const ADDRESS_FIELDS = ['billingAddress', 'billingAddressLine2', 'billingPostalCode', 'billingCity', 'billingState', 'billingCountry'] as const
export const NULLABLE_PROFILE_FIELDS = ['billingName', ...ADDRESS_FIELDS, 'billingVatNumber'] as const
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
  if (body.themePreference !== undefined) patch.themePreference = body.themePreference
  // Suffixe du titre (SPEC-91) : vide = null (affichage par défaut,
  // sans tiret). La validation caractères/longueur et le droit de
  // plan sont vérifiés par la route API avant ce patch.
  if (body.titleSuffix !== undefined) patch.titleSuffix = normalizeTitleSuffix(body.titleSuffix)
  return patch
}
