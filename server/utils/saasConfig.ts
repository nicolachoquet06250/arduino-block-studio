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
  stripeSecretKey: string
  stripeWebhookSecret: string
  stripePriceMakerMonthly: string
  stripePriceMakerYearly: string
  stripePriceClasseMonthly: string
  stripePriceClasseYearly: string
  stripeTrialDays: number
  abbyApiKey: string
  abbyVatCode: string
  abbyBaseUrl: string
  // Gemini (SPEC-85) : clé API serveur, jamais exposée au client.
  geminiApiKey: string
  // Canal vocal de classe (SPEC-82) : STUN par défaut, TURN optionnel.
  voiceStunUrls: string
  voiceTurnUrls: string
  voiceTurnUsername: string
  voiceTurnCredential: string
}
export function saasConfig(event?: any): SaasConfig {
  const rc = event ? useRuntimeConfig(event) : ({} as any)
  const env = process.env
  // Valeur runtimeConfig vide = absente : on retombe sur process.env, où le
  // plugin runtime-env charge .env généré par le pipeline.
  const pick = (rcKey: string, ...envNames: string[]) =>
    String(rc[rcKey] || envNames.map(n => env[n]).find(Boolean) || '')
  return {
    cognitoRegion: pick('cognitoRegion', 'NUXT_COGNITO_REGION', 'COGNITO_REGION') || 'eu-west-3',
    cognitoUserPoolId: pick('cognitoUserPoolId', 'NUXT_COGNITO_USER_POOL_ID', 'COGNITO_USER_POOL_ID'),
    cognitoClientId: pick('cognitoClientId', 'NUXT_COGNITO_CLIENT_ID', 'COGNITO_CLIENT_ID'),
    cognitoClientSecret: pick('cognitoClientSecret', 'NUXT_COGNITO_CLIENT_SECRET', 'COGNITO_CLIENT_SECRET'),
    awsAccessKeyId: pick('awsAccessKeyId', 'NUXT_AWS_ACCESS_KEY_ID', 'AWS_ACCESS_KEY_ID'),
    awsSecretAccessKey: pick('awsSecretAccessKey', 'NUXT_AWS_SECRET_ACCESS_KEY', 'AWS_SECRET_ACCESS_KEY'),
    databaseUrl: pick('databaseUrl', 'NUXT_DATABASE_URL', 'DATABASE_URL'),
    ownerEmail: pick('saasOwnerEmail', 'NUXT_SAAS_OWNER_EMAIL', 'SAAS_OWNER_EMAIL').trim().toLowerCase(),
    appOrigin: pick('appOrigin', 'NUXT_PUBLIC_APP_ORIGIN', 'APP_ORIGIN'),
    // Mode dev explicite uniquement : jamais activé par défaut, jamais en prod
    // sans que Nicolas pose lui-même la variable.
    authDevMode: pick('authDevMode', 'NUXT_AUTH_DEV_MODE', 'AUTH_DEV_MODE') === 'true',
    stripeSecretKey: pick('stripeSecretKey', 'NUXT_STRIPE_SECRET_KEY', 'STRIPE_SECRET_KEY'),
    stripeWebhookSecret: pick('stripeWebhookSecret', 'NUXT_STRIPE_WEBHOOK_SECRET', 'STRIPE_WEBHOOK_SECRET'),
    stripePriceMakerMonthly: pick('stripePriceMakerMonthly', 'NUXT_STRIPE_PRICE_MAKER_MONTHLY', 'STRIPE_PRICE_MAKER_MONTHLY'),
    stripePriceMakerYearly: pick('stripePriceMakerYearly', 'NUXT_STRIPE_PRICE_MAKER_YEARLY', 'STRIPE_PRICE_MAKER_YEARLY'),
    stripePriceClasseMonthly: pick('stripePriceClasseMonthly', 'NUXT_STRIPE_PRICE_CLASSE_MONTHLY', 'STRIPE_PRICE_CLASSE_MONTHLY'),
    stripePriceClasseYearly: pick('stripePriceClasseYearly', 'NUXT_STRIPE_PRICE_CLASSE_YEARLY', 'STRIPE_PRICE_CLASSE_YEARLY'),
    stripeTrialDays: Number(pick('stripeTrialDays', 'NUXT_STRIPE_TRIAL_DAYS', 'STRIPE_TRIAL_DAYS') || 14),
    abbyApiKey: pick('abbyApiKey', 'NUXT_ABBY_API_KEY', 'ABBY_API_KEY'),
    abbyVatCode: pick('abbyVatCode', 'NUXT_ABBY_VAT_CODE', 'ABBY_VAT_CODE'),
    abbyBaseUrl: pick('abbyBaseUrl', 'NUXT_ABBY_BASE_URL', 'ABBY_BASE_URL') || 'https://api.abby.fr',
    geminiApiKey: pick('geminiApiKey', 'NUXT_GEMINI_API_KEY'),
    voiceStunUrls: pick('voiceStunUrls', 'NUXT_VOICE_STUN_URLS', 'VOICE_STUN_URLS'),
    voiceTurnUrls: pick('voiceTurnUrls', 'NUXT_VOICE_TURN_URLS', 'VOICE_TURN_URLS'),
    voiceTurnUsername: pick('voiceTurnUsername', 'NUXT_VOICE_TURN_USERNAME', 'VOICE_TURN_USERNAME'),
    voiceTurnCredential: pick('voiceTurnCredential', 'NUXT_VOICE_TURN_CREDENTIAL', 'VOICE_TURN_CREDENTIAL'),
  }
}
export const cognitoConfigured = (c: SaasConfig) => !!(c.cognitoUserPoolId && c.cognitoClientId)
// API admin Cognito signée SigV4 (SPEC-86) : synchronisation rôle base
// <-> groupe Cognito. Ce sont les seules opérations qui utilisent
// NUXT_AWS_ACCESS_KEY_ID / NUXT_AWS_SECRET_ACCESS_KEY (utilisateur IAM
// dédié, permissions minimales cognito-idp:CreateGroup,
// AdminAddUserToGroup, AdminRemoveUserFromGroup sur le pool de
// l'environnement — voir docs/specifications/86-*.md).
export const awsAdminConfigured = (c: SaasConfig) =>
  !!(c.cognitoUserPoolId && c.awsAccessKeyId && c.awsSecretAccessKey)
// Prix Stripe sélectionnés en administration (ADR-0033) : la clé secrète
// liste le catalogue. Les Price IDs d'environnement sont le secours
// initial (base vide) et le mapping webhook des anciens abonnements.
export const stripeConfigured = (c: SaasConfig) => !!c.stripeSecretKey
export const abbyConfigured = (c: SaasConfig) => !!c.abbyApiKey
export const geminiConfigured = (c: SaasConfig) => !!c.geminiApiKey
export const dbConfigured = (c: SaasConfig) => !!c.databaseUrl
export function saasUnavailable(what: string) {
  return createError({ statusCode: 503, statusMessage: `${what} non configuré : variables d'environnement manquantes (voir docs/technique/variables-environnement-saas.md).` })
}
