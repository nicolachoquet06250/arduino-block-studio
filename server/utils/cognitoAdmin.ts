// API admin Amazon Cognito signée AWS SigV4, sans SDK (SPEC-86).
//
// Pourquoi : attribuer/retirer un rôle d'administration dans
// l'application doit ajouter/retirer l'utilisateur du groupe Cognito
// portant le même nom (demande Nicolas 2026-12-19). Ces opérations
// (CreateGroup, AdminAddUserToGroup, AdminRemoveUserFromGroup) sont
// des API d'administration : elles exigent des identifiants AWS signés
// SigV4, contrairement aux API publiques d'authentification de
// cognito.ts (ClientId + SecretHash).
//
// Identifiants : NUXT_AWS_ACCESS_KEY_ID / NUXT_AWS_SECRET_ACCESS_KEY
// (utilisateur IAM dédié par environnement, permissions minimales :
// cognito-idp:CreateGroup, cognito-idp:AdminAddUserToGroup,
// cognito-idp:AdminRemoveUserFromGroup, ressource = ARN du pool de
// l'environnement uniquement). Secrets jamais journalisés : ni en-tête
// Authorization, ni corps de requête, ni clé dans les logs — seulement
// opération, statut HTTP, code AWS et message AWS sanitisé.
import { createHash, createHmac } from 'node:crypto'
import { logCognitoError, sanitizeAwsMessage } from './cognito'
import { awsAdminConfigured, type SaasConfig } from './saasConfig'

export class CognitoAdminError extends Error {
  constructor(
    public code: string,
    message: string,
    public httpStatus: number | null = null,
    public awsMessage = '',
  ) { super(message) }
}

const sha256Hex = (data: string) => createHash('sha256').update(data, 'utf8').digest('hex')
const hmac = (key: Buffer | string, data: string) => createHmac('sha256', key).update(data, 'utf8').digest()

export interface SigV4Input {
  region: string
  accessKeyId: string
  secretAccessKey: string
  target: string
  body: string
  date?: Date
}
// Signature SigV4 du service cognito-idp (POST / JSON 1.1). Fonction
// pure et déterministe à date fixée : testée unitairement contre un
// vecteur recalculé indépendamment. L'en-tête Authorization produit
// n'est jamais journalisé par l'appelant.
export function signCognitoAdminRequest(input: SigV4Input): Record<string, string> {
  const host = `cognito-idp.${input.region}.amazonaws.com`
  const now = input.date ?? new Date()
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const dateStamp = amzDate.slice(0, 8)
  const headers: Record<string, string> = {
    'content-type': 'application/x-amz-json-1.1',
    host,
    'x-amz-date': amzDate,
    'x-amz-target': input.target,
  }
  const signedHeaders = Object.keys(headers).sort().join(';')
  const canonicalHeaders = Object.keys(headers).sort().map(k => `${k}:${headers[k]!.trim()}\n`).join('')
  const canonicalRequest = ['POST', '/', '', canonicalHeaders, signedHeaders, sha256Hex(input.body)].join('\n')
  const scope = `${dateStamp}/${input.region}/cognito-idp/aws4_request`
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n')
  const kDate = hmac(`AWS4${input.secretAccessKey}`, dateStamp)
  const kRegion = hmac(kDate, input.region)
  const kService = hmac(kRegion, 'cognito-idp')
  const kSigning = hmac(kService, 'aws4_request')
  const signature = createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex')
  return {
    'Content-Type': headers['content-type']!,
    'X-Amz-Date': amzDate,
    'X-Amz-Target': input.target,
    Authorization: `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  }
}

const ADMIN_ERRORS_FR: Record<string, string> = {
  AccessDeniedException: 'droits AWS insuffisants pour l’API admin Cognito (permissions IAM du pool à vérifier)',
  UnauthorizedException: 'identifiants AWS refusés par Cognito (clé ou droits IAM à vérifier)',
  InvalidSignatureException: 'signature AWS refusée par Cognito (clé secrète ou région à vérifier)',
  UserNotFoundException: 'utilisateur introuvable dans le pool Cognito de cet environnement',
  ResourceNotFoundException: 'groupe ou pool Cognito introuvable dans cet environnement',
  GroupExistsException: 'groupe Cognito déjà existant',
  LimitExceededException: 'limite Cognito atteinte, réessayez dans quelques minutes',
  TooManyRequestsException: 'trop de requêtes Cognito, réessayez dans quelques minutes',
  InternalErrorException: 'erreur interne Cognito, réessayez dans quelques minutes',
  CognitoUnavailableException: 'service Cognito injoignable, réessayez dans quelques minutes',
}
export const cognitoAdminErrorFr = (code: string): string =>
  ADMIN_ERRORS_FR[code] ?? 'erreur Cognito inattendue (détail sanitisé dans les logs serveur cognito.error)'

async function cognitoAdminCall(c: SaasConfig, op: string, body: Record<string, any>): Promise<any> {
  if (!awsAdminConfigured(c))
    throw new CognitoAdminError('AwsAdminNotConfigured',
      'identifiants AWS admin absents (NUXT_AWS_ACCESS_KEY_ID / NUXT_AWS_SECRET_ACCESS_KEY)')
  const target = `AWSCognitoIdentityProviderService.${op}`
  const payload = JSON.stringify(body)
  let res: Response
  try {
    res = await fetch(`https://cognito-idp.${c.cognitoRegion}.amazonaws.com/`, {
      method: 'POST',
      headers: signCognitoAdminRequest({
        region: c.cognitoRegion, accessKeyId: c.awsAccessKeyId,
        secretAccessKey: c.awsSecretAccessKey, target, body: payload,
      }),
      body: payload,
    })
  } catch (err: any) {
    const awsMessage = sanitizeAwsMessage(err?.message ?? err)
    logCognitoError(op, null, 'NetworkError', awsMessage)
    throw new CognitoAdminError('CognitoUnavailableException', cognitoAdminErrorFr('CognitoUnavailableException'), null, awsMessage)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const code = String(data.__type ?? '').split('#').pop() || 'Unknown'
    const awsMessage = sanitizeAwsMessage(data.message ?? data.Message ?? '')
    logCognitoError(op, res.status, code, awsMessage)
    throw new CognitoAdminError(code, cognitoAdminErrorFr(code), res.status, awsMessage)
  }
  return data
}

// Crée le groupe du rôle s'il est absent (idempotent : GroupExists =
// déjà là, succès). C'est ce qui rend le groupe super-admin-readonly
// automatique dès la première désignation, sans création manuelle.
export async function ensureCognitoGroup(c: SaasConfig, group: string): Promise<{ created: boolean }> {
  try {
    await cognitoAdminCall(c, 'CreateGroup', {
      UserPoolId: c.cognitoUserPoolId, GroupName: group,
      Description: `Rôle d'administration ${group} — ArduinoBlock Studio (synchronisé depuis l'administration, SPEC-86)`,
    })
    return { created: true }
  } catch (err) {
    if (err instanceof CognitoAdminError && err.code === 'GroupExistsException')
      return { created: false }
    throw err
  }
}

export interface CognitoUserRef { sub?: string | null, email?: string | null }
// Nom d'utilisateur Cognito pour les API admin : le sub d'abord (cas
// pool « email comme attribut de connexion », où le Username réel est
// le sub et les alias ne sont pas résolus par les API admin), repli
// sur l'email si le sub est inconnu (cas Username = email). Les deux
// inconnus = UserNotFoundException franche.
async function withUsername<T>(user: CognitoUserRef, run: (username: string) => Promise<T>): Promise<T> {
  const candidates = [...new Set([user.sub, user.email].map(v => String(v ?? '').trim()).filter(Boolean))]
  if (!candidates.length)
    throw new CognitoAdminError('UserNotFoundException', cognitoAdminErrorFr('UserNotFoundException'))
  let last: unknown
  for (const username of candidates) {
    try { return await run(username) }
    catch (err) {
      last = err
      if (!(err instanceof CognitoAdminError) || err.code !== 'UserNotFoundException') throw err
    }
  }
  throw last
}

// Ajout idempotent : ajouter un membre déjà présent est un succès
// côté Cognito, donc redésigner le même rôle répare sans erreur.
export async function addUserToCognitoGroup(c: SaasConfig, user: CognitoUserRef, group: string): Promise<void> {
  await withUsername(user, username => cognitoAdminCall(c, 'AdminAddUserToGroup', {
    UserPoolId: c.cognitoUserPoolId, Username: username, GroupName: group,
  }))
}

// Retrait idempotent : groupe absent ou utilisateur absent du pool =
// objectif déjà atteint (rien à retirer), signalé en avertissement par
// l'appelant via le retour, jamais en échec bloquant de révocation.
export async function removeUserFromCognitoGroup(
  c: SaasConfig, user: CognitoUserRef, group: string,
): Promise<{ removed: boolean, absent?: 'group' | 'user' }> {
  try {
    await withUsername(user, username => cognitoAdminCall(c, 'AdminRemoveUserFromGroup', {
      UserPoolId: c.cognitoUserPoolId, Username: username, GroupName: group,
    }))
    return { removed: true }
  } catch (err) {
    if (err instanceof CognitoAdminError && err.code === 'ResourceNotFoundException')
      return { removed: false, absent: 'group' }
    if (err instanceof CognitoAdminError && err.code === 'UserNotFoundException')
      return { removed: false, absent: 'user' }
    throw err
  }
}
