#!/usr/bin/env node
// Génère .env à partir des secrets GitHub Actions (consigne Nicolas
// 2026-12-17 : les variables d'environnement sont générées dans le pipeline).
//
// Usage pipeline : node scripts/generate-runtime-env.mjs [chemin-sortie]
// Les valeurs viennent de l'environnement du job (secrets mappés dans le
// workflow). Aucune valeur n'est affichée : seuls les noms présents/absents
// sont journalisés. Les variables absentes ou vides sont omises : le serveur
// dégrade proprement les routes concernées (503 explicite), le déploiement
// n'échoue pas tant que Nicolas n'a pas posé tous les secrets.
// NUXT_AUTH_DEV_MODE n'est jamais généré : mode dev local uniquement.

import { chmodSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// Doit rester aligné avec RUNTIME_ENV_KEYS de server/utils/runtimeEnv.ts
// (vérifié par tests/unit/saasRuntimeEnv.test.ts).
export const RUNTIME_ENV_KEYS = [
  'NUXT_COGNITO_REGION',
  'NUXT_COGNITO_USER_POOL_ID',
  'NUXT_COGNITO_CLIENT_ID',
  'NUXT_COGNITO_CLIENT_SECRET',
  'NUXT_AWS_ACCESS_KEY_ID',
  'NUXT_AWS_SECRET_ACCESS_KEY',
  'NUXT_DATABASE_URL',
  'NUXT_SAAS_OWNER_EMAIL',
  'NUXT_PUBLIC_APP_ORIGIN',
  'NUXT_STRIPE_SECRET_KEY',
  'NUXT_STRIPE_WEBHOOK_SECRET',
  'NUXT_STRIPE_PRICE_MAKER_MONTHLY',
  'NUXT_STRIPE_PRICE_MAKER_YEARLY',
  'NUXT_STRIPE_PRICE_CLASSE_MONTHLY',
  'NUXT_STRIPE_PRICE_CLASSE_YEARLY',
  'NUXT_STRIPE_TRIAL_DAYS',
  'NUXT_ABBY_API_KEY',
  'NUXT_ABBY_VAT_CODE',
  'NUXT_ABBY_BASE_URL',
  'NUXT_GEMINI_API_KEY',
  'NUXT_VOICE_STUN_URLS',
  'NUXT_VOICE_TURN_URLS',
  'NUXT_VOICE_TURN_USERNAME',
  'NUXT_VOICE_TURN_CREDENTIAL',
]

// Valeurs par défaut non secrètes, posées si le secret correspondant est absent.
const DEFAULTS = {
  NUXT_COGNITO_REGION: 'eu-west-3',
  NUXT_PUBLIC_APP_ORIGIN: 'https://arduino-block-studio.nicolas-choquet.fr',
  NUXT_STRIPE_TRIAL_DAYS: '14',
  NUXT_ABBY_BASE_URL: 'https://api.abby.fr',
}

// Échappement sûr pour le parseur de server/utils/runtimeEnv.ts.
export function formatEnvValue(value) {
  return '"' + String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r') + '"'
}

export function buildRuntimeEnv(env = process.env) {
  // En staging (ADR-0034), l'origine publique de production ne doit jamais
  // servir de défaut : sans secret staging dédié, la variable est omise et
  // signalée manquante (le workflow exige d'ailleurs ce secret en staging).
  const defaults = env.DEPLOY_ENVIRONMENT === 'staging'
    ? { ...DEFAULTS, NUXT_PUBLIC_APP_ORIGIN: undefined }
    : DEFAULTS
  const present = []
  const missing = []
  const lines = [
    '# Généré par le pipeline GitHub Actions depuis les secrets du dépôt.',
    '# Ne pas éditer sur le serveur : changer le secret GitHub puis relancer le pipeline.',
  ]
  for (const key of RUNTIME_ENV_KEYS) {
    let value = env[key]
    if ((value === undefined || value === '') && key === 'NUXT_DATABASE_URL') {
      value = env.DATABASE_URL
    }
    if (value === undefined || value === '') value = defaults[key]
    if (value === undefined || value === '') {
      missing.push(key)
      continue
    }
    present.push(key)
    lines.push(`${key}=${formatEnvValue(value)}`)
  }
  return { content: lines.join('\n') + '\n', present, missing }
}

function main() {
  const output = process.argv[2] || '.env'
  const { content, present, missing } = buildRuntimeEnv()
  // 644 dans le runner : scp-action archive via tar sous un autre
  // utilisateur, un .env en 600 y est illisible (« tar: can't open '.env':
  // Permission denied », constaté 2026-12-17). Le runner est éphémère et
  // mono-job ; la restriction réelle est le chmod 600 appliqué sur le
  // serveur juste après le transfert (étape ssh-action du workflow).
  writeFileSync(output, content, { mode: 0o644 })
  chmodSync(output, 0o644)
  console.log(`[generate-runtime-env] ${output} généré : ${present.length} variable(s) présente(s) (${present.join(', ') || 'aucune'}).`)
  if (missing.length) {
    console.log(`::warning::[generate-runtime-env] secrets absents, routes concernées en dégradation propre : ${missing.join(', ')}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
