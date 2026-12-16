// Configuration SaaS — TOUT passe par variables d'environnement (consigne
// Nicolas 2026-12-16). Aucun identifiant en dur. Voir docs/technique/variables-environnement-saas.md
export interface SaasConfig {
  cognitoRegion: string
  cognitoUserPoolId: string
  cognitoClientId: string
  cognitoClientSecret: string
  awsAccessKeyId: string
  awsSecretAccessKey: string
  databaseUrl: string
  ownerEmail: string
  appOrigin: string
  authDevMode: boolean
}
export function saasConfig(event?: any): SaasConfig {
  const rc = event ? useRuntimeConfig(event) : ({} as any)
  const env = process.env
  const pick = (rcKey: string, ...envNames: string[]) =>
    String(rc[rcKey] ?? envNames.map(n => env[n]).find(Boolean) ?? '')
  return {
    cognitoRegion: pick('cognitoRegion', 'NUXT_COGNITO_REGION', 'COGNITO_REGION') || 'eu-west-3',
    cognitoUserPoolId: pick('cognitoUserPoolId', 'NUXT_COGNITO_USER_POOL_ID', 'COGNITO_USER_POOL_ID'),
    cognitoClientId: pick('cognitoClientId', 'NUXT_COGNITO_CLIENT_ID', 'COGNITO_CLIENT_ID'),
    cognitoClientSecret: pick('cognitoClientSecret', 'NUXT_COGNITO_CLIENT_SECRET', 'COGNITO_CLIENT_SECRET'),
    awsAccessKeyId: pick('awsAccessKeyId', 'NUXT_AWS_ACCESS_KEY_ID', 'AWS_ACCESS_KEY_ID'),
    awsSecretAccessKey: pick('awsSecretAccessKey', 'NUXT_AWS_SECRET_ACCESS_KEY', 'AWS_SECRET_ACCESS_KEY'),
    databaseUrl: pick('databaseUrl', 'NUXT_DATABASE_URL', 'DATABASE_URL'),
    ownerEmail: pick('saasOwnerEmail', 'NUXT_SAAS_OWNER_EMAIL', 'SAAS_OWNER_EMAIL').toLowerCase(),
    appOrigin: pick('appOrigin', 'NUXT_PUBLIC_APP_ORIGIN', 'APP_ORIGIN'),
    // Mode dev explicite uniquement : jamais activé par défaut, jamais en prod
    // sans que Nicolas pose lui-même la variable.
    authDevMode: pick('authDevMode', 'NUXT_AUTH_DEV_MODE', 'AUTH_DEV_MODE') === 'true',
  }
}
export const cognitoConfigured = (c: SaasConfig) => !!(c.cognitoUserPoolId && c.cognitoClientId)
export const dbConfigured = (c: SaasConfig) => !!c.databaseUrl
export function saasUnavailable(what: string) {
  return createError({ statusCode: 503, statusMessage: `${what} non configuré : variables d'environnement manquantes (voir docs/technique/variables-environnement-saas.md).` })
}
