// Client Amazon Cognito (eu-west-3) via l'API JSON publique, sans SDK :
// aucun secret dans le code, identifiants par variables d'environnement.
// Mode dev explicite (AUTH_DEV_MODE=true) : magasin mémoire local, comptes de
// démonstration documentés, jamais actif par défaut.
import { createHmac } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { cognitoConfigured, saasUnavailable, type SaasConfig } from './saasConfig'

export interface AuthTokens { accessToken: string, idToken: string, refreshToken?: string, expiresIn: number }
export interface AuthIdentity { sub: string, email: string, name: string, groups: string[], totpEnabled: boolean }
export type LoginResult =
  | { kind: 'tokens', tokens: AuthTokens }
  | { kind: 'mfa', session: string, challenge: string }
  | { kind: 'mfa_setup', session: string }

const ERRORS_FR: Record<string, string> = {
  NotAuthorizedException: 'Email ou mot de passe incorrect.',
  UserNotFoundException: 'Email ou mot de passe incorrect.',
  UserNotConfirmedException: 'Adresse email non confirmée : saisissez le code reçu par email.',
  UsernameExistsException: 'Un compte existe déjà avec cet email.',
  AliasExistsException: 'Un compte existe déjà avec cet email.',
  CodeMismatchException: 'Code incorrect, vérifiez et réessayez.',
  ExpiredCodeException: 'Code expiré : demandez un nouveau code.',
  InvalidPasswordException: 'Mot de passe trop faible : 8 caractères minimum, majuscule, minuscule et chiffre.',
  LimitExceededException: 'Trop de tentatives, réessayez dans quelques minutes.',
  TooManyRequestsException: 'Trop de tentatives, réessayez dans quelques minutes.',
  TooManyFailedAttemptsException: 'Trop de tentatives, réessayez dans quelques minutes.',
  InvalidParameterException: 'Paramètre invalide, vérifiez les champs.',
  PasswordResetRequiredException: 'Mot de passe à réinitialiser : utilisez « Mot de passe oublié ».',
  ResourceNotFoundException: 'Service de compte temporairement indisponible, réessayez dans quelques minutes.',
  InternalErrorException: 'Service de compte temporairement indisponible, réessayez dans quelques minutes.',
  CognitoUnavailableException: 'Service de compte temporairement indisponible, réessayez dans quelques minutes.',
}

// Message AWS assaini avant journalisation : jamais de mot de passe, secret,
// SecretHash, jeton, code ou email dans les logs serveur. Le message brut
// n'est jamais renvoyé au client ; seul le message français affiné ci-dessous
// (patterns connus et sûrs) est affiché.
export function sanitizeAwsMessage(raw: unknown, maxLength = 300): string {
  let message = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .replace(/\b(?:password|passwd|secret_?hash|client_?secret|secret|access_?token|id_?token|refresh_?token|token|session|confirmation_?code|code|username)\s*[:=]\s*\S+/gi, (m) => `${m.split(/[:=]/)[0]}=[redacted]`)
    .replace(/(invalid email address format for)\s+\S+/gi, '$1 [redacted]')
    .replace(/'[^']{24,}'/g, "'[redacted]'")
    .replace(/\beyJ[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){1,2}\b/g, '[token]')
    .replace(/\b[A-Za-z0-9+/=_-]{32,}\b/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
  if (message.length > maxLength) message = `${message.slice(0, maxLength - 1)}…`
  return message
}

// Erreur de configuration du pool/client Cognito (flux non activé, client
// inconnu, secret hash refusé…) : message honnête, aucun détail sensible
// (ni nom de flux, ni identifiant) renvoyé au client ; la cause exacte reste
// dans le log serveur cognito.error.
export const COGNITO_CONFIG_MESSAGE = 'Service de compte mal configuré pour cet environnement : ce n’est pas votre mot de passe. Réessayez plus tard ou contactez le support.'

// Affinage sûr du message utilisateur à partir du message AWS sanitisé et de
// l'opération : seuls des motifs connus sont traduits, jamais le texte AWS
// brut. Incident staging 2026-12-18 : « USER_PASSWORD_AUTH flow not enabled
// for this client » (InitiateAuth) contient « password » et produisait à tort
// le message politique mot de passe. Les erreurs de configuration sont donc
// testées AVANT tout motif mot de passe, et la politique mot de passe n'est
// renvoyée que pour InvalidPasswordException ou un message AWS qui parle
// réellement de la politique (jamais sur le seul mot « password »).
export function cognitoUserMessage(code: string, awsMessage = '', operation = ''): string {
  const m = awsMessage.toLowerCase()
  // Configuration client/pool, quel que soit le code AWS : flux
  // d'authentification non activé (USER_PASSWORD_AUTH, REFRESH_TOKEN_AUTH,
  // SRP…), client/pool inconnu, secret hash ou secret client refusé,
  // inscription interdite, MFA non activé sur le pool, attribut non
  // inscriptible par le client.
  if (/flow not enabled|auth flow|authentication flow|not enabled for this client|password authentication is not enabled/.test(m)
    || /user pool client does not exist|client does not exist|user pool .* does not exist|invalid client/.test(m)
    || /secret hash|client secret|unable to verify secret hash/.test(m)
    || /sign ?up is not permitted|signup not allowed|self-registration/.test(m)
    || /mfa .*not enabled|software token mfa .*not/.test(m)
    || /attribute.*not.*(writable|allowed)|cannot update.*attribute/.test(m)
    || /username cannot be of (email|phone) format/.test(m))
    return COGNITO_CONFIG_MESSAGE
  if (code === 'InvalidParameterException') {
    if (/invalid email|email address format|username should be either an email|invalid.*username/.test(m))
      return 'Adresse email invalide, vérifiez son format.'
    // Vraie politique mot de passe uniquement : message AWS explicite de
    // politique, et seulement sur une opération qui définit un mot de passe
    // (inscription, réinitialisation, changement) ou sans opération connue.
    // À la connexion (InitiateAuth), un InvalidParameterException ne parle
    // jamais de la politique : pas de message trompeur.
    const passwordSetting = !operation || ['SignUp', 'ConfirmForgotPassword', 'ChangePassword'].includes(operation)
    if (passwordSetting && /password (must|should|did not conform|does not conform|not long enough|is too (short|weak|long)|cannot be)|password policy|password.*(uppercase|lowercase|numeric|digit|symbol|special character)/.test(m))
      return 'Mot de passe invalide : 8 caractères minimum, majuscule, minuscule et chiffre.'
    if (/confirmation code|invalid code|code.*invalid/.test(m))
      return 'Code incorrect, vérifiez et réessayez.'
    if (/attribute.*\bname\b|\bname\b.*(length|invalid|constraint)/.test(m))
      return 'Nom invalide ou trop long, vérifiez le champ nom.'
    if (/phone/.test(m)) return 'Numéro de téléphone invalide, vérifiez le champ.'
    if (/session.*(expired|invalid)|invalid session/.test(m))
      return 'Session expirée, reconnectez-vous.'
    if (/user pool|client|does not exist|not found/.test(m))
      return COGNITO_CONFIG_MESSAGE
  }
  if (code === 'InvalidPasswordException') {
    const missing: string[] = []
    if (/uppercase/.test(m)) missing.push('une majuscule')
    if (/lowercase/.test(m)) missing.push('une minuscule')
    if (/numeric|number|digit/.test(m)) missing.push('un chiffre')
    if (/symbol|special/.test(m)) missing.push('un caractère spécial')
    if (/length|at least|minimum/.test(m)) missing.push('8 caractères minimum')
    if (missing.length) return `Mot de passe trop faible : il faut ${missing.join(', ')}.`
  }
  return ERRORS_FR[code] ?? 'Erreur d’authentification, réessayez.'
}

export class AuthError extends Error {
  constructor(
    public code: string,
    message?: string,
    public httpStatus: number | null = null,
    public awsMessage = '',
  ) { super(message ?? ERRORS_FR[code] ?? 'Erreur d’authentification, réessayez.') }
}

// Log serveur structuré (JSON, une ligne) de toute erreur Cognito :
// opération, statut HTTP, code AWS, message AWS sanitisé tronqué.
// Aucun corps de requête n'est journalisé (mots de passe, SecretHash, jetons).
export function logCognitoError(operation: string, httpStatus: number | null, awsCode: string, awsMessage: unknown) {
  console.error(JSON.stringify({
    event: 'cognito.error',
    operation,
    httpStatus,
    awsCode,
    awsMessage: sanitizeAwsMessage(awsMessage),
  }))
}

function secretHash(c: SaasConfig, username: string) {
  if (!c.cognitoClientSecret) return undefined
  return createHmac('sha256', c.cognitoClientSecret).update(username + c.cognitoClientId).digest('base64')
}
async function cognitoCall(c: SaasConfig, op: string, body: Record<string, any>): Promise<any> {
  if (!cognitoConfigured(c)) throw saasUnavailable('Cognito')
  let res: Response
  try {
    res = await fetch(`https://cognito-idp.${c.cognitoRegion}.amazonaws.com/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': `AWSCognitoIdentityProviderService.${op}` },
      body: JSON.stringify(body),
    })
  } catch (err: any) {
    const awsMessage = sanitizeAwsMessage(err?.message ?? err)
    logCognitoError(op, null, 'NetworkError', awsMessage)
    throw new AuthError('CognitoUnavailableException', ERRORS_FR.CognitoUnavailableException, null, awsMessage)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const code = String(data.__type ?? '').split('#').pop() || 'Unknown'
    const awsMessage = sanitizeAwsMessage(data.message ?? data.Message ?? '')
    logCognitoError(op, res.status, code, awsMessage)
    throw new AuthError(code, cognitoUserMessage(code, awsMessage, op), res.status, awsMessage)
  }
  return data
}
const tokensOf = (r: any): AuthTokens => ({
  accessToken: r.AuthenticationResult.AccessToken, idToken: r.AuthenticationResult.IdToken,
  refreshToken: r.AuthenticationResult.RefreshToken, expiresIn: r.AuthenticationResult.ExpiresIn ?? 3600,
})

// ---------- Mode développement local (AUTH_DEV_MODE=true uniquement) ----------
interface DevUser { sub: string, email: string, password: string, name: string, groups: string[], confirmed: boolean, totp: boolean }
const devUsers = new Map<string, DevUser>()
// Mot de passe de démonstration construit (jamais un vrai secret, jamais en clair dans le dépôt).
const devPassword = (label: string) => `${label}!${2026}`
function seedDev() {
  if (devUsers.size) return
  const seed: DevUser[] = [
    { sub: 'dev-marie', email: 'marie@exemple.fr', password: devPassword('Maker'), name: 'Marie Dupont', groups: [], confirmed: true, totp: false },
    { sub: 'dev-nicolas', email: 'nicolas@exemple.fr', password: devPassword('Owner'), name: 'Nicolas Choquet', groups: ['super-admin'], confirmed: true, totp: true },
    { sub: 'dev-support', email: 'support@exemple.fr', password: devPassword('Support'), name: 'Sonia Support', groups: ['support'], confirmed: true, totp: true },
    { sub: 'dev-finance', email: 'finance@exemple.fr', password: devPassword('Finance'), name: 'Farid Finance', groups: ['finance'], confirmed: true, totp: true },
    { sub: 'dev-readonly', email: 'readonly@exemple.fr', password: devPassword('Readonly'), name: 'Rita Readonly', groups: ['super-admin-readonly'], confirmed: true, totp: true },
  ]
  for (const u of seed) devUsers.set(u.email, u)
}
const devTokens = (u: DevUser): AuthTokens => ({
  accessToken: `dev-access.${u.sub}`, idToken: `dev-id.${u.sub}`, refreshToken: `dev-refresh.${u.sub}`, expiresIn: 3600,
})
// Synchronisation rôle -> groupes en mode dev (SPEC-86) : même contrat
// que l'API admin Cognito réelle (ajout au groupe du rôle, retrait des
// autres groupes de rôle), sur le magasin mémoire local. L'utilisateur
// dev est retrouvé par sub ou par email ; absent = erreur explicite,
// jamais de succès silencieux.
export function devSyncRoleGroups(
  identity: { sub?: string | null, email?: string | null },
  addGroup: string | null,
  removeGroups: string[],
): { groups: string[] } {
  seedDev()
  const email = String(identity.email ?? '').trim().toLowerCase()
  const u = [...devUsers.values()].find(x => (identity.sub && x.sub === identity.sub) || (email && x.email === email))
  if (!u) throw new AuthError('UserNotFoundException', 'Utilisateur introuvable dans le magasin dev.')
  u.groups = u.groups.filter(g => !removeGroups.includes(g))
  if (addGroup && !u.groups.includes(addGroup)) u.groups.push(addGroup)
  return { groups: [...u.groups] }
}
export const DEV_CONFIRM_CODE = '123456'
export const DEV_TOTP_CODE = '123456'

// ---------- Opérations ----------
export async function authRegister(c: SaasConfig, email: string, password: string, name: string) {
  email = email.trim().toLowerCase()
  if (c.authDevMode) {
    seedDev()
    if (devUsers.has(email)) throw new AuthError('UsernameExistsException')
    devUsers.set(email, { sub: `dev-${Date.now()}`, email, password, name, groups: [], confirmed: false, totp: false })
    return { needsConfirmation: true }
  }
  await cognitoCall(c, 'SignUp', { ClientId: c.cognitoClientId, SecretHash: secretHash(c, email), Username: email, Password: password,
    UserAttributes: [{ Name: 'email', Value: email }, ...(name ? [{ Name: 'name', Value: name }] : [])] })
  return { needsConfirmation: true }
}
export async function authConfirm(c: SaasConfig, email: string, code: string) {
  email = email.trim().toLowerCase()
  if (c.authDevMode) {
    seedDev(); const u = devUsers.get(email)
    if (!u || code !== DEV_CONFIRM_CODE) throw new AuthError('CodeMismatchException')
    u.confirmed = true; return { confirmed: true }
  }
  await cognitoCall(c, 'ConfirmSignUp', { ClientId: c.cognitoClientId, SecretHash: secretHash(c, email), Username: email, ConfirmationCode: code })
  return { confirmed: true }
}
export async function authResend(c: SaasConfig, email: string) {
  email = email.trim().toLowerCase()
  if (c.authDevMode) return { resent: true }
  await cognitoCall(c, 'ResendConfirmationCode', { ClientId: c.cognitoClientId, SecretHash: secretHash(c, email), Username: email })
  return { resent: true }
}
export async function authLogin(c: SaasConfig, email: string, password: string): Promise<LoginResult> {
  email = email.trim().toLowerCase()
  if (c.authDevMode) {
    seedDev(); const u = devUsers.get(email)
    if (!u || u.password !== password) throw new AuthError('NotAuthorizedException')
    if (!u.confirmed) throw new AuthError('UserNotConfirmedException')
    if (u.totp) return { kind: 'mfa', session: `dev-mfa.${u.sub}`, challenge: 'SOFTWARE_TOKEN_MFA' }
    return { kind: 'tokens', tokens: devTokens(u) }
  }
  const r = await cognitoCall(c, 'InitiateAuth', { ClientId: c.cognitoClientId, AuthFlow: 'USER_PASSWORD_AUTH',
    AuthParameters: { USERNAME: email, PASSWORD: password, ...(secretHash(c, email) ? { SECRET_HASH: secretHash(c, email) } : {}) } })
  if (r.ChallengeName === 'SOFTWARE_TOKEN_MFA' || r.ChallengeName === 'SMS_MFA')
    return { kind: 'mfa', session: r.Session, challenge: r.ChallengeName }
  if (r.ChallengeName === 'MFA_SETUP') return { kind: 'mfa_setup', session: r.Session }
  return { kind: 'tokens', tokens: tokensOf(r) }
}
export async function authMfa(c: SaasConfig, email: string, session: string, code: string): Promise<AuthTokens> {
  email = email.trim().toLowerCase()
  if (c.authDevMode) {
    seedDev(); const u = [...devUsers.values()].find(x => `dev-mfa.${x.sub}` === session)
    if (!u || code !== DEV_TOTP_CODE) throw new AuthError('CodeMismatchException')
    return devTokens(u)
  }
  const r = await cognitoCall(c, 'RespondToAuthChallenge', { ClientId: c.cognitoClientId, ChallengeName: 'SOFTWARE_TOKEN_MFA', Session: session,
    ChallengeResponses: { USERNAME: email, SOFTWARE_TOKEN_MFA_CODE: code, ...(secretHash(c, email) ? { SECRET_HASH: secretHash(c, email) } : {}) } })
  return tokensOf(r)
}
export async function authForgot(c: SaasConfig, email: string) {
  email = email.trim().toLowerCase()
  if (!c.authDevMode)
    await cognitoCall(c, 'ForgotPassword', { ClientId: c.cognitoClientId, SecretHash: secretHash(c, email), Username: email })
  return { sent: true }
}
export async function authReset(c: SaasConfig, email: string, code: string, password: string) {
  email = email.trim().toLowerCase()
  if (c.authDevMode) {
    seedDev(); const u = devUsers.get(email)
    if (!u || code !== DEV_CONFIRM_CODE) throw new AuthError('CodeMismatchException')
    u.password = password; return { reset: true }
  }
  await cognitoCall(c, 'ConfirmForgotPassword', { ClientId: c.cognitoClientId, SecretHash: secretHash(c, email), Username: email, ConfirmationCode: code, Password: password })
  return { reset: true }
}
export async function authRefresh(c: SaasConfig, refreshToken: string, sub: string): Promise<AuthTokens | null> {
  if (c.authDevMode) {
    seedDev(); const u = [...devUsers.values()].find(x => x.sub === sub)
    return u && refreshToken === `dev-refresh.${sub}` ? devTokens(u) : null
  }
  try {
    const r = await cognitoCall(c, 'InitiateAuth', { ClientId: c.cognitoClientId, AuthFlow: 'REFRESH_TOKEN_AUTH',
      AuthParameters: { REFRESH_TOKEN: refreshToken, ...(secretHash(c, sub) ? { SECRET_HASH: secretHash(c, sub) } : {}) } })
    const t = tokensOf(r); t.refreshToken = refreshToken; return t
  } catch { return null }
}
export async function authTotpEnroll(c: SaasConfig, accessToken: string, email: string) {
  if (c.authDevMode) return { secret: 'DEV-ONLY', otpauth: `otpauth://totp/ArduinoBlockStudio:${encodeURIComponent(email)}?secret=DEV-ONLY&issuer=ArduinoBlockStudio` }
  const r = await cognitoCall(c, 'AssociateSoftwareToken', { AccessToken: accessToken })
  return { secret: r.SecretCode, otpauth: `otpauth://totp/ArduinoBlockStudio:${encodeURIComponent(email)}?secret=${r.SecretCode}&issuer=ArduinoBlockStudio` }
}
export async function authTotpVerify(c: SaasConfig, accessToken: string, sub: string, code: string) {
  if (c.authDevMode) {
    seedDev(); const u = [...devUsers.values()].find(x => x.sub === sub)
    if (!u || code !== DEV_TOTP_CODE) throw new AuthError('CodeMismatchException')
    u.totp = true; return { enabled: true }
  }
  const r = await cognitoCall(c, 'VerifySoftwareToken', { AccessToken: accessToken, UserCode: code, FriendlyDeviceName: 'ArduinoBlock Studio' })
  if (r.Status !== 'SUCCESS') throw new AuthError('CodeMismatchException')
  await cognitoCall(c, 'SetUserMFAPreference', { AccessToken: accessToken, SoftwareTokenMfaSettings: { Enabled: true, PreferredMfa: true } })
  return { enabled: true }
}
export async function authTotpDisable(c: SaasConfig, accessToken: string, sub: string) {
  if (c.authDevMode) { seedDev(); const u = [...devUsers.values()].find(x => x.sub === sub); if (u) u.totp = false; return { enabled: false } }
  await cognitoCall(c, 'SetUserMFAPreference', { AccessToken: accessToken, SoftwareTokenMfaSettings: { Enabled: false, PreferredMfa: false } })
  return { enabled: false }
}
export async function authChangePassword(c: SaasConfig, accessToken: string, sub: string, previous: string, proposed: string) {
  if (c.authDevMode) {
    seedDev(); const u = [...devUsers.values()].find(x => x.sub === sub)
    if (!u || u.password !== previous) throw new AuthError('NotAuthorizedException')
    u.password = proposed; return { changed: true }
  }
  await cognitoCall(c, 'ChangePassword', { AccessToken: accessToken, PreviousPassword: previous, ProposedPassword: proposed })
  return { changed: true }
}
export async function authDeleteUser(c: SaasConfig, accessToken: string, sub: string) {
  if (c.authDevMode) { seedDev(); for (const [k, u] of devUsers) if (u.sub === sub) devUsers.delete(k); return { deleted: true } }
  await cognitoCall(c, 'DeleteUser', { AccessToken: accessToken })
  return { deleted: true }
}
export async function authGlobalSignOut(c: SaasConfig, accessToken: string) {
  if (!c.authDevMode) await cognitoCall(c, 'GlobalSignOut', { AccessToken: accessToken }).catch(() => {})
  return { signedOut: true }
}

// Vérification JWT côté serveur (JWKS du pool eu-west-3) + état TOTP via GetUser.
// C'est la seule porte d'entrée du provisionnement en base : aucun utilisateur
// applicatif n'est créé sans identité vérifiée ici (signature, issuer,
// audience, token_use=id, email vérifié quand le claim est présent).
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null
export async function verifyIdentity(c: SaasConfig, idToken: string, accessToken: string): Promise<AuthIdentity | null> {
  if (c.authDevMode) {
    seedDev()
    const sub = idToken.replace('dev-id.', '')
    const u = [...devUsers.values()].find(x => x.sub === sub)
    return u && idToken.startsWith('dev-id.') ? { sub: u.sub, email: u.email, name: u.name, groups: u.groups, totpEnabled: u.totp } : null
  }
  if (!cognitoConfigured(c)) return null
  try {
    const issuer = `https://cognito-idp.${c.cognitoRegion}.amazonaws.com/${c.cognitoUserPoolId}`
    jwks ??= createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`))
    const { payload } = await jwtVerify(idToken, jwks, { issuer, audience: c.cognitoClientId })
    if (payload.token_use !== 'id') {
      logCognitoError('VerifyIdToken', null, 'InvalidTokenUse', `token_use=${String(payload.token_use ?? '')}`)
      return null
    }
    const emailVerified = payload.email_verified
    if (emailVerified === false || emailVerified === 'false') {
      logCognitoError('VerifyIdToken', null, 'EmailNotVerified', 'email_verified=false')
      return null
    }
    let totpEnabled = false
    let email = String(payload.email ?? '').trim().toLowerCase()
    let name = String(payload.name ?? '').trim()
    try {
      const me = await cognitoCall(c, 'GetUser', { AccessToken: accessToken })
      totpEnabled = (me.UserMFASettingList ?? []).includes('SOFTWARE_TOKEN_MFA')
      // Repli attributs GetUser : email/nom disponibles pour le
      // provisionnement même si le JWT ne les porte pas.
      const attrs = Object.fromEntries((me.UserAttributes ?? []).map((a: any) => [a.Name, a.Value]))
      if (!email && attrs.email) email = String(attrs.email).trim().toLowerCase()
      if (!name && attrs.name) name = String(attrs.name).trim()
      if (attrs.email_verified === 'false') {
        logCognitoError('VerifyIdToken', null, 'EmailNotVerified', 'email_verified=false (GetUser)')
        return null
      }
    } catch { /* déjà journalisé par cognitoCall ; session sans GetUser : TOTP non enrôlé */ }
    if (!payload.sub || !email) {
      logCognitoError('VerifyIdToken', null, 'MissingIdentityClaim', !payload.sub ? 'sub absent' : 'email absent')
      return null
    }
    return {
      sub: String(payload.sub), email, name,
      groups: Array.isArray(payload['cognito:groups']) ? payload['cognito:groups'] as string[] : [], totpEnabled,
    }
  } catch (err: any) {
    logCognitoError('VerifyIdToken', null, String(err?.code ?? err?.name ?? 'JwtVerifyError'), err?.message ?? err)
    return null
  }
}
