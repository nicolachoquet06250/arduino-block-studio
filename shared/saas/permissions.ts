// Matrice de permissions ADR-0029 — contrat des contrôles serveur.
// Le navigateur ne décide jamais des droits : chaque route API revérifie.
export type AdminRole = 'proprietaire' | 'super_admin' | 'super_admin_readonly' | 'support' | 'finance'
export type Capability =
  | 'kpi' | 'users' | 'support' | 'suspend' | 'subscriptions' | 'refund'
  | 'plans' | 'pricing' | 'promo' | 'flags' | 'audit' | 'designate_admin' | 'reset_admin_mfa' | 'legal_pages' | 'legal_consult'

const MATRIX: Record<Capability, AdminRole[]> = {
  kpi: ['finance', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  users: ['support', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  support: ['support', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  suspend: ['support', 'super_admin', 'proprietaire'],
  subscriptions: ['finance', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  refund: ['finance', 'super_admin', 'proprietaire'],
  plans: ['finance', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  // Prix TTC et jours d'essai : propriétaire uniquement (décision Nicolas
  // 2026-12-17, ADR-0031). Finance/super admin lisent les plans mais ne
  // modifient ni les prix ni l'essai ; refus serveur, pas seulement UI.
  pricing: ['proprietaire'],
  promo: ['finance', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  flags: ['super_admin', 'proprietaire', 'super_admin_readonly'],
  audit: ['finance', 'super_admin', 'proprietaire', 'super_admin_readonly'],
  designate_admin: ['proprietaire'],
  reset_admin_mfa: ['proprietaire'],
  // Pages légales éditables (SPEC-84, demande Nicolas 2026-12-19) :
  // propriétaire uniquement, comme les prix — lecture du brouillon,
  // édition, publication et upload d'images refusés aux autres rôles.
  legal_pages: ['proprietaire'],
  // Consultation des éditeurs légaux (brouillon + images) : propriétaire et
  // Super admin Readonly ; enregistrer/publier/uploader reste propriétaire.
  legal_consult: ['proprietaire', 'super_admin_readonly'],
}
export const canAdmin = (role: AdminRole | null | undefined, capability: Capability): boolean =>
  !!role && MATRIX[capability].includes(role)

// Super admin Readonly (demande Nicolas 2026-12-19) : accès lecture à tout
// le dashboard administrateur, AUCUNE écriture — refus serveur sur toutes
// les routes d'écriture admin (requireAdmin write), pas seulement UI.
export const isReadonlyAdmin = (role: AdminRole | null | undefined): boolean =>
  role === 'super_admin_readonly'
export const canAdminWrite = (role: AdminRole | null | undefined, capability: Capability): boolean =>
  !isReadonlyAdmin(role) && canAdmin(role, capability)

// Groupes Cognito -> rôle d'administration (ADR-0025/0029).
export const COGNITO_GROUPS: Record<string, AdminRole> = {
  'super-admin': 'super_admin',
  'super-admin-readonly': 'super_admin_readonly',
  support: 'support',
  finance: 'finance',
}
// Rôle assignable -> groupe Cognito portant le même nom (SPEC-86,
// demande Nicolas 2026-12-19 : « Quand tu met ou enlève un rôle a un
// utilisateur, il faut le mettre dans le groupe portant le même nom
// dans cognito »). Le propriétaire n'a pas de groupe : son accès vient
// de la désignation en base / SAAS_OWNER_EMAIL, non révocable.
export const ASSIGNABLE_ADMIN_ROLES = ['super_admin', 'super_admin_readonly', 'support', 'finance'] as const
export type AssignableAdminRole = typeof ASSIGNABLE_ADMIN_ROLES[number]
export const ROLE_TO_COGNITO_GROUP: Record<AssignableAdminRole, string> = {
  super_admin: 'super-admin',
  super_admin_readonly: 'super-admin-readonly',
  support: 'support',
  finance: 'finance',
}
export const isAssignableAdminRole = (role: string): role is AssignableAdminRole =>
  (ASSIGNABLE_ADMIN_ROLES as readonly string[]).includes(role)
export const cognitoGroupForRole = (role: AdminRole | string | null | undefined): string | null =>
  role && isAssignableAdminRole(role) ? ROLE_TO_COGNITO_GROUP[role] : null
export function roleFromGroups(groups: string[] | undefined): AdminRole | null {
  if (!groups) return null
  for (const role of ['super_admin', 'super_admin_readonly', 'support', 'finance'] as const) {
    const group = Object.keys(COGNITO_GROUPS).find(g => COGNITO_GROUPS[g] === role)
    if (group && groups.includes(group)) return role
  }
  return null
}
export const ROLE_LABELS: Record<AdminRole, string> = {
  proprietaire: 'Propriétaire', super_admin: 'Super admin', super_admin_readonly: 'Super admin Readonly', support: 'Support', finance: 'Finance',
}
