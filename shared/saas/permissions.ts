// Matrice de permissions ADR-0029 — contrat des contrôles serveur.
// Le navigateur ne décide jamais des droits : chaque route API revérifie.
export type AdminRole = 'proprietaire' | 'super_admin' | 'support' | 'finance'
export type Capability =
  | 'kpi' | 'users' | 'support' | 'suspend' | 'subscriptions' | 'refund'
  | 'plans' | 'pricing' | 'promo' | 'flags' | 'audit' | 'designate_admin' | 'reset_admin_mfa'

const MATRIX: Record<Capability, AdminRole[]> = {
  kpi: ['finance', 'super_admin', 'proprietaire'],
  users: ['support', 'super_admin', 'proprietaire'],
  support: ['support', 'super_admin', 'proprietaire'],
  suspend: ['support', 'super_admin', 'proprietaire'],
  subscriptions: ['finance', 'super_admin', 'proprietaire'],
  refund: ['finance', 'super_admin', 'proprietaire'],
  plans: ['finance', 'super_admin', 'proprietaire'],
  // Prix TTC et jours d'essai : propriétaire uniquement (décision Nicolas
  // 2026-12-17, ADR-0031). Finance/super admin lisent les plans mais ne
  // modifient ni les prix ni l'essai ; refus serveur, pas seulement UI.
  pricing: ['proprietaire'],
  promo: ['finance', 'super_admin', 'proprietaire'],
  flags: ['super_admin', 'proprietaire'],
  audit: ['finance', 'super_admin', 'proprietaire'],
  designate_admin: ['proprietaire'],
  reset_admin_mfa: ['proprietaire'],
}
export const canAdmin = (role: AdminRole | null | undefined, capability: Capability): boolean =>
  !!role && MATRIX[capability].includes(role)

// Groupes Cognito -> rôle d'administration (ADR-0025/0029).
export const COGNITO_GROUPS: Record<string, AdminRole> = {
  'super-admin': 'super_admin',
  support: 'support',
  finance: 'finance',
}
export function roleFromGroups(groups: string[] | undefined): AdminRole | null {
  if (!groups) return null
  for (const role of ['super_admin', 'support', 'finance'] as const) {
    const group = Object.keys(COGNITO_GROUPS).find(g => COGNITO_GROUPS[g] === role)
    if (group && groups.includes(group)) return role
  }
  return null
}
export const ROLE_LABELS: Record<AdminRole, string> = {
  proprietaire: 'Propriétaire', super_admin: 'Super admin', support: 'Support', finance: 'Finance',
}
