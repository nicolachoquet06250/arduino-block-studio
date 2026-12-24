// Synchronisation rôle d'administration (base) <-> groupe Cognito du
// même nom (SPEC-86, demande Nicolas 2026-12-19).
//
// Règle d'ordre, pensée pour ne jamais accorder un droit incohérent
// (l'accès admin exige rôle base ET groupe du JWT identiques,
// session.ts) :
// - Désigner / changer de rôle : Cognito d'abord (créer le groupe si
//   absent, ajouter l'utilisateur), base ensuite, retrait des autres
//   groupes de rôle en dernier. Échec Cognito = rien ne change en
//   base. Échec base après ajout = retrait compensatoire du groupe.
//   Échec du retrait des anciens groupes = rôle effectif mais
//   avertissement explicite + audit ; redésigner le même rôle répare
//   (idempotent).
// - Révoquer : retrait Cognito d'abord (tous les groupes de rôle, ce
//   qui nettoie aussi toute divergence), base ensuite. Échec base
//   après retrait = accès déjà fermé côté groupe, message explicite,
//   réessayer est idempotent.
// - Identifiants AWS absents (hors mode dev) : refus AVANT tout
//   changement, message nommant les variables — jamais de désignation
//   base seule silencieuse qui recréerait la divergence.
// Toute issue (succès, échec partiel, refus de configuration) est
// journalisée dans audit_log sans aucun secret.
import {
  ASSIGNABLE_ADMIN_ROLES, ROLE_LABELS, ROLE_TO_COGNITO_GROUP,
  type AssignableAdminRole,
} from '#shared/saas/permissions'
import { devSyncRoleGroups } from './cognito'
import {
  addUserToCognitoGroup, ensureCognitoGroup, removeUserFromCognitoGroup,
  type CognitoUserRef,
} from './cognitoAdmin'
import { awsAdminConfigured, type SaasConfig } from './saasConfig'
import { designateAdmin, getAdmin, isOwnerAdminRow, revokeAdmin, type Row } from './store'

export interface RoleSyncDeps {
  getAdmin: (c: SaasConfig, userId: number) => Promise<Row | null>
  designateAdmin: (c: SaasConfig, by: number, userId: number, role: string) => Promise<Row>
  revokeAdmin: (c: SaasConfig, userId: number) => Promise<boolean>
  audit: (action: string, detail: Record<string, any>) => Promise<void>
  ensureGroup: (c: SaasConfig, group: string) => Promise<{ created: boolean }>
  addToGroup: (c: SaasConfig, user: CognitoUserRef, group: string) => Promise<void>
  removeFromGroup: (c: SaasConfig, user: CognitoUserRef, group: string) => Promise<{ removed: boolean, absent?: 'group' | 'user' }>
}
const realDeps = (audit: RoleSyncDeps['audit']): RoleSyncDeps => ({
  getAdmin, designateAdmin, revokeAdmin, audit,
  ensureGroup: ensureCognitoGroup,
  addToGroup: addUserToCognitoGroup,
  removeFromGroup: removeUserFromCognitoGroup,
})

export interface CognitoSyncReport {
  group: string | null
  createdGroup: boolean
  removedGroups: string[]
  warnings: string[]
  devMode: boolean
}
const otherGroups = (role: AssignableAdminRole) =>
  ASSIGNABLE_ADMIN_ROLES.filter(r => r !== role).map(r => ROLE_TO_COGNITO_GROUP[r])
const allGroups = () => ASSIGNABLE_ADMIN_ROLES.map(r => ROLE_TO_COGNITO_GROUP[r])

function syncError(statusCode: number, statusMessage: string) {
  return createError({ statusCode, statusMessage })
}
const errorFr = (err: any): string =>
  String(err?.message ?? err ?? 'erreur inconnue').slice(0, 300)

async function requireSyncConfigured(
  c: SaasConfig, deps: RoleSyncDeps, action: string, detail: Record<string, any>,
) {
  if (c.authDevMode || awsAdminConfigured(c)) return
  await deps.audit('admin.cognito_sync_failed', { ...detail, action, stage: 'configuration', error: 'identifiants AWS admin absents' })
  throw syncError(503,
    'Synchronisation Cognito impossible : identifiants AWS admin absents côté serveur '
    + '(NUXT_AWS_ACCESS_KEY_ID et NUXT_AWS_SECRET_ACCESS_KEY, utilisateur IAM limité aux groupes du pool — '
    + 'voir docs/specifications/86-synchronisation-roles-groupes-cognito.md). Aucun rôle n’a été modifié.')
}

// Désignation / changement de rôle avec synchronisation groupe.
// target : ligne utilisateur base (id, cognitoSub, email).
export async function designateRoleWithCognitoSync(
  c: SaasConfig,
  input: { actorId: number, target: Row, role: AssignableAdminRole },
  audit: RoleSyncDeps['audit'],
  depsOverride?: Partial<RoleSyncDeps>,
): Promise<{ admin: Row, cognito: CognitoSyncReport, note: string }> {
  const deps = { ...realDeps(audit), ...depsOverride }
  const cognitoOverridden = !!(depsOverride?.ensureGroup || depsOverride?.addToGroup || depsOverride?.removeFromGroup)
  const { actorId, target, role } = input
  const group = ROLE_TO_COGNITO_GROUP[role]
  const userRef: CognitoUserRef = { sub: target.cognitoSub, email: target.email }
  const existing = await deps.getAdmin(c, Number(target.id))
  if (existing && isOwnerAdminRow(existing)) {
    // Propriétaire : pas de groupe Cognito, rôle non modifiable ici.
    return {
      admin: existing,
      cognito: { group: null, createdGroup: false, removedGroups: [], warnings: [], devMode: c.authDevMode },
      note: 'Propriétaire : accès non révocable, aucun groupe Cognito associé (désignation en base uniquement).',
    }
  }
  const previousRole = existing?.role ?? null
  await requireSyncConfigured(c, deps, 'designate', { role, group, targetEmail: target.email })

  // 1) Cognito d'abord : groupe créé si absent, utilisateur ajouté.
  let createdGroup = false
  if (c.authDevMode && !cognitoOverridden) {
    try {
      devSyncRoleGroups(userRef, group, otherGroups(role))
    } catch (err) {
      await deps.audit('admin.cognito_sync_failed', { action: 'designate', stage: 'cognito_dev', role, group, targetEmail: target.email, error: errorFr(err) })
      throw syncError(502, `Synchronisation Cognito (mode dev) refusée : ${errorFr(err)} Rôle inchangé.`)
    }
  } else {
    try {
      createdGroup = (await deps.ensureGroup(c, group)).created
      await deps.addToGroup(c, userRef, group)
    } catch (err) {
      await deps.audit('admin.cognito_sync_failed', { action: 'designate', stage: 'cognito', role, group, createdGroup, targetEmail: target.email, error: errorFr(err) })
      throw syncError(502,
        `Synchronisation Cognito refusée (${errorFr(err)}) : le rôle n’a pas été modifié en base. `
        + 'Vérifiez les droits IAM du pool puis réessayez — l’opération est idempotente.')
    }
  }

  // 2) Base ensuite ; échec = retrait compensatoire du groupe ajouté
  // (sauf si l'utilisateur y était déjà par son rôle précédent).
  let admin: Row
  try {
    admin = await deps.designateAdmin(c, actorId, Number(target.id), role)
  } catch (err) {
    let rollback = 'non tenté (rôle précédent identique)'
    if (previousRole !== role) {
      try {
        if (c.authDevMode && !cognitoOverridden) devSyncRoleGroups(userRef, null, [group])
        else await deps.removeFromGroup(c, userRef, group)
        rollback = 'groupe retiré'
      } catch { rollback = 'ÉCHEC du retrait compensatoire : divergence possible, redésignez pour réparer' }
    }
    await deps.audit('admin.cognito_sync_failed', { action: 'designate', stage: 'base', role, group, targetEmail: target.email, error: errorFr(err), rollback })
    throw syncError(502,
      `Groupe Cognito « ${group} » synchronisé mais enregistrement du rôle en base refusé (${errorFr(err)}) ; `
      + `compensation : ${rollback}. Réessayez la désignation (idempotente).`)
  }

  // 3) Retrait des autres groupes de rôle (changement de rôle et
  // réparation de divergence). Échec non bloquant mais explicite :
  // un ancien groupe prioritaire peut faire refuser l'accès admin
  // (divergence groupe/base) jusqu'à réparation.
  const removedGroups: string[] = []
  const warnings: string[] = []
  if (!c.authDevMode || cognitoOverridden) {
    for (const other of otherGroups(role)) {
      try {
        const r = await deps.removeFromGroup(c, userRef, other)
        if (r.removed) removedGroups.push(other)
      } catch (err) {
        warnings.push(`retrait de l’ancien groupe « ${other} » refusé (${errorFr(err)})`)
      }
    }
  } else {
    removedGroups.push(...otherGroups(role))
  }
  await deps.audit('admin.designate', {
    role, previousRole, group, createdGroup, removedGroups, warnings,
    targetEmail: target.email, devMode: c.authDevMode,
  })
  const note = `Rôle ${ROLE_LABELS[role]} attribué et groupe Cognito « ${group} » synchronisé`
    + `${createdGroup ? ' (groupe créé)' : ''}`
    + `${removedGroups.length ? `, retiré de : ${removedGroups.join(', ')}` : ''}.`
    + ' Effet à la prochaine connexion (ou renouvellement de session) de la personne.'
    + (warnings.length ? ` ⚠ Partiel : ${warnings.join(' ; ')}. Redésignez le même rôle pour réparer.` : '')
  return { admin, cognito: { group, createdGroup, removedGroups, warnings, devMode: c.authDevMode }, note }
}

// Révocation avec retrait du groupe Cognito du même nom (et de tout
// autre groupe de rôle, nettoyage de divergence). Retourne null si
// aucun rôle actif ou propriétaire (refus géré par la route).
export async function revokeRoleWithCognitoSync(
  c: SaasConfig,
  input: { target: Row },
  audit: RoleSyncDeps['audit'],
  depsOverride?: Partial<RoleSyncDeps>,
): Promise<{ revoked: true, cognito: CognitoSyncReport, note: string } | null> {
  const deps = { ...realDeps(audit), ...depsOverride }
  const cognitoOverridden = !!(depsOverride?.ensureGroup || depsOverride?.addToGroup || depsOverride?.removeFromGroup)
  const { target } = input
  const existing = await deps.getAdmin(c, Number(target.id))
  if (!existing || isOwnerAdminRow(existing)) return null
  const role = String(existing.role)
  const group = ROLE_TO_COGNITO_GROUP[role as AssignableAdminRole] ?? null
  const userRef: CognitoUserRef = { sub: target.cognitoSub, email: target.email }
  await requireSyncConfigured(c, deps, 'revoke', { role, group, targetEmail: target.email })

  // 1) Cognito d'abord : retrait de tous les groupes de rôle.
  const removedGroups: string[] = []
  const warnings: string[] = []
  if (c.authDevMode && !cognitoOverridden) {
    try {
      devSyncRoleGroups(userRef, null, allGroups())
      removedGroups.push(...allGroups())
    } catch (err) {
      await deps.audit('admin.cognito_sync_failed', { action: 'revoke', stage: 'cognito_dev', role, group, targetEmail: target.email, error: errorFr(err) })
      throw syncError(502, `Synchronisation Cognito (mode dev) refusée : ${errorFr(err)} Rôle inchangé.`)
    }
  } else {
    for (const g of allGroups()) {
      try {
        const r = await deps.removeFromGroup(c, userRef, g)
        if (r.removed) removedGroups.push(g)
        else if (r.absent === 'user') warnings.push('utilisateur absent du pool Cognito : aucun groupe à retirer')
      } catch (err) {
        await deps.audit('admin.cognito_sync_failed', { action: 'revoke', stage: 'cognito', role, group, failedGroup: g, removedGroups, targetEmail: target.email, error: errorFr(err) })
        throw syncError(502,
          `Retrait du groupe Cognito « ${g} » refusé (${errorFr(err)}) : le rôle n’a pas été révoqué en base. `
          + 'Vérifiez les droits IAM du pool puis réessayez — l’opération est idempotente.')
      }
    }
  }

  // 2) Base ensuite ; échec = accès déjà fermé côté groupe.
  let revoked = false
  try {
    revoked = await deps.revokeAdmin(c, Number(target.id))
  } catch (err) {
    await deps.audit('admin.cognito_sync_failed', { action: 'revoke', stage: 'base', role, group, removedGroups, targetEmail: target.email, error: errorFr(err) })
    throw syncError(502,
      `Groupes Cognito retirés (${removedGroups.join(', ') || 'aucun'}) mais révocation en base refusée (${errorFr(err)}) : `
      + 'l’accès administration est déjà fermé côté Cognito, réessayez la révocation pour aligner la base (idempotent).')
  }
  if (!revoked) return null
  await deps.audit('admin.revoke', {
    role, group, removedGroups, warnings, targetEmail: target.email, devMode: c.authDevMode,
  })
  const note = `Rôle ${ROLE_LABELS[role as AssignableAdminRole] ?? role} révoqué et utilisateur retiré du groupe Cognito`
    + `${group ? ` « ${group} »` : ''}${removedGroups.length > 1 ? ` (aussi : ${removedGroups.filter(g => g !== group).join(', ')})` : ''}.`
    + ' Effet à la prochaine connexion (ou renouvellement de session) de la personne.'
    + (warnings.length ? ` ⚠ ${warnings.join(' ; ')}.` : '')
  return { revoked: true, cognito: { group, createdGroup: false, removedGroups, warnings, devMode: c.authDevMode }, note }
}
