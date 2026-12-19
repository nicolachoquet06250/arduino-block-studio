import { afterEach, describe, expect, it, vi } from 'vitest'
import { cognitoGroupForRole, roleFromGroups } from '#shared/saas/permissions'
import { designateRoleWithCognitoSync, revokeRoleWithCognitoSync } from '../../server/utils/adminRoleSync'
import { signCognitoAdminRequest } from '../../server/utils/cognitoAdmin'
import { verifyIdentity } from '../../server/utils/cognito'
import type { SaasConfig } from '../../server/utils/saasConfig'

// SPEC-86 : attribuer/retirer un rôle synchronise le groupe Cognito du
// même nom. Cognito simulé (fetch mocké / dépendances injectées) :
// aucun appel AWS réel, aucun secret réel.
;(globalThis as any).createError = (o: any) => Object.assign(new Error(o.statusMessage), o)

const config = (over: Partial<SaasConfig> = {}): SaasConfig => ({
  cognitoRegion: 'eu-west-3', cognitoUserPoolId: 'eu-west-3_testpool',
  cognitoClientId: 'client-test', cognitoClientSecret: '',
  awsAccessKeyId: ['cle', 'acces', 'test'].join('-'), awsSecretAccessKey: ['valeur', 'test', 'non', 'secrete'].join('-'),
  databaseUrl: '', ownerEmail: 'nicolas@exemple.fr', appOrigin: '',
  authDevMode: false, stripeSecretKey: '', stripeWebhookSecret: '',
  stripePriceMakerMonthly: '', stripePriceMakerYearly: '',
  stripePriceClasseMonthly: '', stripePriceClasseYearly: '',
  stripeTrialDays: 14, abbyApiKey: '', abbyVatCode: '', abbyBaseUrl: '',
  geminiApiKey: '', voiceStunUrls: '', voiceTurnUrls: '',
  voiceTurnUsername: '', voiceTurnCredential: '', ...over,
})
const target = { id: 7, cognitoSub: 'sub-7', email: 'cible@exemple.fr', displayName: 'Cible' } as any

// Double Cognito admin : enregistre les opérations, répond selon le
// scénario (code d'erreur AWS par opération).
function cognitoDouble(scenario: Record<string, string> = {}) {
  const calls: { op: string, body: any, headers: any }[] = []
  const fetchMock = vi.fn(async (_url: string, init: any) => {
    const op = String(init.headers['X-Amz-Target']).split('.').pop()!
    const body = JSON.parse(init.body)
    calls.push({ op, body, headers: init.headers })
    const error = scenario[op] ?? (op === 'AdminRemoveUserFromGroup' && scenario[`remove:${body.GroupName}`])
    if (error)
      return new Response(JSON.stringify({ __type: `com.amazonaws.cognito#${error}`, message: 'double' }), { status: 400 })
    return new Response(JSON.stringify(op === 'CreateGroup' ? { Group: { GroupName: body.GroupName } } : {}), { status: 200 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return calls
}
function storeDouble(existing: any = null) {
  const audits: { action: string, detail: any }[] = []
  const state = { admin: existing, designated: null as any, revoked: false }
  return {
    audits, state,
    audit: async (action: string, detail: any) => { audits.push({ action, detail }) },
    deps: {
      getAdmin: async () => state.admin,
      designateAdmin: async (_c: any, _by: number, userId: number, role: string) => {
        state.designated = { userId, role }
        state.admin = { id: 1, userId, role, isOwner: false }
        return state.admin
      },
      revokeAdmin: async () => { state.revoked = true; state.admin = null; return true },
    },
  }
}
afterEach(() => vi.unstubAllGlobals())

describe('synchronisation rôle base / groupe Cognito (SPEC-86)', () => {
  it('chaque rôle assignable correspond au groupe Cognito du même nom', () => {
    expect(cognitoGroupForRole('super_admin')).toBe('super-admin')
    expect(cognitoGroupForRole('super_admin_readonly')).toBe('super-admin-readonly')
    expect(cognitoGroupForRole('support')).toBe('support')
    expect(cognitoGroupForRole('finance')).toBe('finance')
    expect(cognitoGroupForRole('proprietaire')).toBeNull()
    expect(cognitoGroupForRole(null)).toBeNull()
    // Aller-retour : le groupe synchronisé redonne le même rôle au login.
    for (const role of ['super_admin', 'super_admin_readonly', 'support', 'finance'] as const)
      expect(roleFromGroups([cognitoGroupForRole(role)!])).toBe(role)
  })

  it('signature SigV4 cognito-idp déterministe sans secret exposé', () => {
    const input = {
      region: 'eu-west-3', accessKeyId: ['cle', 'acces', 'test'].join('-'), secretAccessKey: ['valeur', 'test', 'non', 'secrete'].join('-'),
      target: 'AWSCognitoIdentityProviderService.AdminAddUserToGroup',
      body: '{"UserPoolId":"eu-west-3_testpool","Username":"sub-7","GroupName":"support"}',
      date: new Date('2026-12-19T10:00:00Z'),
    }
    const headers = signCognitoAdminRequest(input)
    expect(headers['X-Amz-Date']).toBe('20261219T100000Z')
    expect(headers.Authorization).toMatch(
      /^AWS4-HMAC-SHA256 Credential=cle-acces-test\/20261219\/eu-west-3\/cognito-idp\/aws4_request, SignedHeaders=content-type;host;x-amz-date;x-amz-target, Signature=[0-9a-f]{64}$/)
    expect(JSON.stringify(headers)).not.toContain('valeur-test-non-secrete')
    // Même entrée = même signature ; corps différent = signature différente.
    expect(signCognitoAdminRequest(input).Authorization).toBe(headers.Authorization)
    expect(signCognitoAdminRequest({ ...input, body: '{}' }).Authorization).not.toBe(headers.Authorization)
  })

  it('désignation crée le groupe absent, ajoute utilisateur puis base, audit', async () => {
    const calls = cognitoDouble({ 'remove:super-admin': 'ResourceNotFoundException', 'remove:super-admin-readonly': 'ResourceNotFoundException', 'remove:finance': 'ResourceNotFoundException' })
    const store = storeDouble()
    const result = await designateRoleWithCognitoSync(config(), { actorId: 1, target, role: 'support' }, store.audit, store.deps)
    expect(calls.map(x => x.op)).toEqual([
      'CreateGroup', 'AdminAddUserToGroup',
      'AdminRemoveUserFromGroup', 'AdminRemoveUserFromGroup', 'AdminRemoveUserFromGroup',
    ])
    expect(calls[0]!.body).toMatchObject({ UserPoolId: 'eu-west-3_testpool', GroupName: 'support' })
    expect(calls[1]!.body).toMatchObject({ Username: 'sub-7', GroupName: 'support' })
    expect(calls[1]!.headers.Authorization).toContain('cognito-idp/aws4_request')
    expect(store.state.designated).toEqual({ userId: 7, role: 'support' })
    expect(result.cognito).toMatchObject({ group: 'support', createdGroup: true, warnings: [] })
    expect(result.note).toContain('groupe Cognito « support » synchronisé')
    expect(store.audits).toEqual([expect.objectContaining({
      action: 'admin.designate',
      detail: expect.objectContaining({ role: 'support', group: 'support', createdGroup: true }),
    })])
  })

  it('groupe déjà existant et redésignation idempotents', async () => {
    cognitoDouble({ CreateGroup: 'GroupExistsException' })
    const store = storeDouble({ id: 1, userId: 7, role: 'support', isOwner: false })
    const result = await designateRoleWithCognitoSync(config(), { actorId: 1, target, role: 'support' }, store.audit, store.deps)
    expect(result.cognito.createdGroup).toBe(false)
    expect(result.cognito.removedGroups).toEqual(['super-admin', 'super-admin-readonly', 'finance'])
    expect(store.state.designated).toEqual({ userId: 7, role: 'support' })
  })

  it('échec Cognito à la désignation laisse la base inchangée et audite', async () => {
    cognitoDouble({ AdminAddUserToGroup: 'AccessDeniedException' })
    const store = storeDouble()
    await expect(designateRoleWithCognitoSync(config(), { actorId: 1, target, role: 'finance' }, store.audit, store.deps))
      .rejects.toMatchObject({ statusCode: 502, statusMessage: expect.stringContaining('rôle n’a pas été modifié en base') })
    expect(store.state.designated).toBeNull()
    expect(store.audits[0]).toMatchObject({ action: 'admin.cognito_sync_failed', detail: expect.objectContaining({ stage: 'cognito', group: 'finance' }) })
  })

  it('échec base après ajout Cognito retire le groupe en compensation', async () => {
    const calls = cognitoDouble()
    const store = storeDouble()
    const deps = { ...store.deps, designateAdmin: async () => { throw new Error('base indisponible') } }
    await expect(designateRoleWithCognitoSync(config(), { actorId: 1, target, role: 'super_admin' }, store.audit, deps))
      .rejects.toMatchObject({ statusCode: 502, statusMessage: expect.stringContaining('compensation : groupe retiré') })
    const removes = calls.filter(x => x.op === 'AdminRemoveUserFromGroup')
    expect(removes.map(x => x.body.GroupName)).toEqual(['super-admin'])
    expect(store.audits[0]).toMatchObject({ action: 'admin.cognito_sync_failed', detail: expect.objectContaining({ stage: 'base', rollback: 'groupe retiré' }) })
  })

  it('changement de rôle retire ancien groupe, échec partiel signalé', async () => {
    cognitoDouble({ 'remove:super-admin': 'AccessDeniedException' })
    const store = storeDouble({ id: 1, userId: 7, role: 'super_admin', isOwner: false })
    const result = await designateRoleWithCognitoSync(config(), { actorId: 1, target, role: 'support' }, store.audit, store.deps)
    expect(store.state.designated).toEqual({ userId: 7, role: 'support' })
    expect(result.cognito.warnings).toHaveLength(1)
    expect(result.note).toContain('Partiel')
    expect(result.note).toContain('Redésignez le même rôle pour réparer')
    expect(store.audits[0]!.detail).toMatchObject({ previousRole: 'super_admin', warnings: [expect.stringContaining('super-admin')] })
  })

  it('révocation retire tous les groupes de rôle puis la base, groupe absent idempotent', async () => {
    const calls = cognitoDouble({ 'remove:finance': 'ResourceNotFoundException' })
    const store = storeDouble({ id: 1, userId: 7, role: 'support', isOwner: false })
    const result = await revokeRoleWithCognitoSync(config(), { target }, store.audit, store.deps)
    expect(calls.map(x => x.body.GroupName)).toEqual(['super-admin', 'super-admin-readonly', 'support', 'finance'])
    expect(store.state.revoked).toBe(true)
    expect(result!.cognito.removedGroups).toEqual(['super-admin', 'super-admin-readonly', 'support'])
    expect(result!.note).toContain('retiré du groupe Cognito « support »')
    expect(store.audits[0]).toMatchObject({ action: 'admin.revoke', detail: expect.objectContaining({ role: 'support', group: 'support' }) })
  })

  it('échec Cognito à la révocation laisse le rôle en base et audite', async () => {
    cognitoDouble({ AdminRemoveUserFromGroup: 'AccessDeniedException' })
    const store = storeDouble({ id: 1, userId: 7, role: 'finance', isOwner: false })
    await expect(revokeRoleWithCognitoSync(config(), { target }, store.audit, store.deps))
      .rejects.toMatchObject({ statusCode: 502, statusMessage: expect.stringContaining('rôle n’a pas été révoqué en base') })
    expect(store.state.revoked).toBe(false)
    expect(store.audits[0]).toMatchObject({ action: 'admin.cognito_sync_failed', detail: expect.objectContaining({ stage: 'cognito', action: 'revoke' }) })
  })

  it('identifiants AWS absents refusent avant tout changement avec variables nommées', async () => {
    const calls = cognitoDouble()
    const store = storeDouble()
    const noAws = config({ awsAccessKeyId: '', awsSecretAccessKey: '' })
    await expect(designateRoleWithCognitoSync(noAws, { actorId: 1, target, role: 'support' }, store.audit, store.deps))
      .rejects.toMatchObject({ statusCode: 503, statusMessage: expect.stringContaining('NUXT_AWS_ACCESS_KEY_ID') })
    expect(calls).toHaveLength(0)
    expect(store.state.designated).toBeNull()
    expect(store.audits[0]).toMatchObject({ action: 'admin.cognito_sync_failed', detail: expect.objectContaining({ stage: 'configuration' }) })
  })

  it('nom utilisateur Cognito replie du sub vers email si sub inconnu', async () => {
    const calls: any[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: any) => {
      const op = String(init.headers['X-Amz-Target']).split('.').pop()
      const body = JSON.parse(init.body)
      calls.push({ op, body })
      if (op === 'AdminAddUserToGroup' && body.Username === 'sub-7')
        return new Response(JSON.stringify({ __type: 'x#UserNotFoundException', message: 'double' }), { status: 400 })
      return new Response('{}', { status: 200 })
    }))
    const store = storeDouble()
    await designateRoleWithCognitoSync(config(), { actorId: 1, target, role: 'finance' }, store.audit, store.deps)
    const adds = calls.filter(x => x.op === 'AdminAddUserToGroup')
    expect(adds.map(x => x.body.Username)).toEqual(['sub-7', 'cible@exemple.fr'])
    expect(store.state.designated).toEqual({ userId: 7, role: 'finance' })
  })

  it('mode dev synchronise les groupes du magasin local sans identifiants AWS', async () => {
    const dev = config({ authDevMode: true, awsAccessKeyId: '', awsSecretAccessKey: '', cognitoUserPoolId: '' })
    const marie = { id: 3, cognitoSub: 'dev-marie', email: 'marie@exemple.fr' } as any
    const store = storeDouble()
    const designated = await designateRoleWithCognitoSync(dev, { actorId: 1, target: marie, role: 'finance' }, store.audit, store.deps)
    expect(designated.cognito).toMatchObject({ group: 'finance', devMode: true })
    let identity = await verifyIdentity(dev, 'dev-id.dev-marie', 'dev-access.dev-marie')
    expect(identity!.groups).toEqual(['finance'])
    const revoked = await revokeRoleWithCognitoSync(dev, { target: marie }, store.audit, store.deps)
    expect(revoked!.note).toContain('« finance »')
    identity = await verifyIdentity(dev, 'dev-id.dev-marie', 'dev-access.dev-marie')
    expect(identity!.groups).toEqual([])
  })
})
