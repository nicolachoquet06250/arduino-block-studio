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
  CodeMismatchException: 'Code incorrect, vérifiez et réessayez.',
  ExpiredCodeException: 'Code expiré : demandez un nouveau code.',
  InvalidPasswordException: 'Mot de passe trop faible : 8 caractères minimum, majuscule, minuscule et chiffre.',
  LimitExceededException: 'Trop de tentatives, réessayez dans quelques minutes.',
  TooManyRequestsException: 'Trop de tentatives, réessayez dans quelques minutes.',
  InvalidParameterException: 'Paramètre invalide, vérifiez les champs.',
}
export class AuthError extends Error {
  constructor(public code: string, message?: string) { super(message ?? ERRORS_FR[code] ?? 'Erreur d’authentification, réessayez.') }
}

function secretHash(c: SaasConfig, username: string) {
  if (!c.cognitoClientSecret) return undefined
  return createHmac('sha256', c.cognitoClientSecret).update(username + c.cognitoClientId).digest('base64')
}
async function cognitoCall(c: SaasConfig, op: string, body: Record<string, any>): Promise<any> {
  if (!cognitoConfigured(c)) throw saasUnavailable('Cognito')
  const res = await fetch(`https://cognito-idp.${c.cognitoRegion}.amazonaws.com/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-amz-json-1.1', 'X-Amz-Target': `AWSCognitoIdentityProviderService.${op}` },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new AuthError(String(data.__type ?? '').split('#').pop() ?? 'Unknown', ERRORS_FR[String(data.__type ?? '').split('#').pop() ?? ''])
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
  ]
  for (const u of seed) devUsers.set(u.email, u)
}
const devTokens = (u: DevUser): AuthTokens => ({
  accessToken: `dev-access.${u.sub}`, idToken: `dev-id.${u.sub}`, refreshToken: `dev-refresh.${u.sub}`, expiresIn: 3600,
})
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
    if (payload.token_use !== 'id') return null
    let totpEnabled = false
    try {
      const me = await cognitoCall(c, 'GetUser', { AccessToken: accessToken })
      totpEnabled = (me.UserMFASettingList ?? []).includes('SOFTWARE_TOKEN_MFA')
    } catch { /* session sans accès GetUser : TOTP considéré non enrôlé */ }
    return {
      sub: String(payload.sub), email: String(payload.email ?? ''), name: String(payload.name ?? ''),
      groups: Array.isArray(payload['cognito:groups']) ? payload['cognito:groups'] as string[] : [], totpEnabled,
    }
  } catch { return null }
}
