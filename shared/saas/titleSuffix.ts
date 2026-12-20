// Suffixe personnalisé du titre produit (SPEC-91, demande Nicolas
// 2026-12-20) : réservé au plan Classe & Pro et au propriétaire.
// Exemple « ICARE » : header « Arduino Block - ICARE » (ligne 1) puis
// « Studio » / « Doc » (ligne 2), footer « Arduino Block ICARE
// Studio ». Sans suffixe : aucun tiret dans le header
// (« Arduino Block » / « Studio ») et footer « Arduino Block
// Studio ». Le suffixe est une préférence d'affichage du compte
// connecté uniquement : jamais pour un visiteur déconnecté, jamais
// conservé à l'affichage après un retour à Découverte / Maker.
export const TITLE_SUFFIX_MAX_LENGTH = 40

export type TitleSuffixValidation =
  | { ok: true, value: string | null }
  | { ok: false, error: string }

// Normalisation : espaces multiples réduits, tiret de tête retiré
// (l'utilisateur saisit « ICARE », pas « - ICARE » : le tiret est
// ajouté par l'affichage header). Vide = aucun suffixe (null).
export function normalizeTitleSuffix(value: unknown): string | null {
  if (value === null || value === undefined) return null
  const text = String(value).replace(/\s+/g, ' ').trim().replace(/^[-–—]\s*/, '').trim()
  return text === '' || text === 'null' ? null : text
}

// Caractères raisonnables pour un nom d'école / d'organisation :
// lettres (accents compris), chiffres, espaces et ponctuation de nom
// (tiret interne, apostrophe, &, point, +). Tout le reste (balises,
// URL, emoji, sauts de ligne) est refusé côté serveur comme client.
const TITLE_SUFFIX_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} '&’+.-]*$/u

export function validateTitleSuffix(value: unknown): TitleSuffixValidation {
  const normalized = normalizeTitleSuffix(value)
  if (normalized === null) return { ok: true, value: null }
  if (normalized.length > TITLE_SUFFIX_MAX_LENGTH)
    return { ok: false, error: `Suffixe trop long : ${TITLE_SUFFIX_MAX_LENGTH} caractères maximum.` }
  if (!TITLE_SUFFIX_PATTERN.test(normalized))
    return { ok: false, error: 'Suffixe invalide : lettres, chiffres, espaces, tirets, apostrophes, &, . et + uniquement.' }
  return { ok: true, value: normalized }
}

export const planAllowsTitleSuffix = (planCode: string | null | undefined, isOwner = false): boolean =>
  isOwner || planCode === 'classe_pro'

// Suffixe réellement affiché : stocké ET plan éligible. Un compte
// redescendu en Découverte / Maker ne voit plus son suffixe (la
// valeur reste en base et réapparaît s'il repasse en Classe & Pro ;
// l'effacer reste toujours autorisé).
export function effectiveTitleSuffix(
  stored: unknown, planCode: string | null | undefined, isOwner = false,
): string | null {
  if (!planAllowsTitleSuffix(planCode, isOwner)) return null
  const validation = validateTitleSuffix(stored)
  return validation.ok ? validation.value : null
}

// Ligne 1 du header : tiret uniquement si un suffixe est défini.
export const brandHeaderLine = (suffix: string | null | undefined): string =>
  suffix ? `Arduino Block - ${suffix}` : 'Arduino Block'

// Titre complet header (aria-label) : « Arduino Block - ICARE Studio »
// avec suffixe, « Arduino Block Studio » sans (jamais de tiret seul).
export const brandHeaderTitle = (suffix: string | null | undefined, section: string): string =>
  `${brandHeaderLine(suffix)} ${section}`

// Footer : « Arduino Block ICARE Studio » avec suffixe (sans tiret),
// « Arduino Block Studio » sans.
export const brandFooterTitle = (suffix: string | null | undefined): string =>
  suffix ? `Arduino Block ${suffix} Studio` : 'Arduino Block Studio'
