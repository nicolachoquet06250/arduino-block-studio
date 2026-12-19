// Chargement des variables runtime générées par le pipeline GitHub Actions
// à partir des secrets du dépôt (consigne Nicolas 2026-12-17).
//
// Le serveur Nuxt construit (.output/server/index.mjs) ne lit pas les
// fichiers .env tout seul en production : le plugin Nitro
// server/plugins/runtime-env.ts appelle loadRuntimeEnv() au démarrage,
// avant toute requête, pour charger le fichier .env transféré
// par scp à côté de .output/. Voir docs/technique/variables-environnement-saas.md.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

// Liste blanche stricte : seules ces variables peuvent venir du fichier
// généré. NUXT_AUTH_DEV_MODE en est volontairement absent : le mode dev
// ne doit jamais pouvoir être activé par le pipeline de production.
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
] as const

const ALLOWED = new Set<string>(RUNTIME_ENV_KEYS)

// Parse un contenu type .env : KEY=valeur, valeurs entre guillemets doubles
// (échappements \" \\ \n \r) ou simples, commentaires # et lignes vides
// ignorés. Toute clé hors liste blanche est ignorée.
export function parseRuntimeEnv(content: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    if (!ALLOWED.has(key)) continue
    let value = line.slice(eq + 1).trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1).replace(/\\(.)/g, (_m, c: string) =>
        c === 'n' ? '\n' : c === 'r' ? '\r' : c)
    } else if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1)
    }
    out[key] = value
  }
  return out
}

// Emplacements cherchés, dans l'ordre : variable RUNTIME_ENV_FILE, dossier
// de travail du site (racine du déploiement, à côté de .output/), dossier
// .output/ lui-même, puis dossiers parents du dossier de travail.
export function runtimeEnvCandidates(cwd: string = process.cwd()): string[] {
  const candidates: string[] = []
  if (process.env.RUNTIME_ENV_FILE) candidates.push(resolve(process.env.RUNTIME_ENV_FILE))
  let dir = resolve(cwd)
  for (let i = 0; i < 4; i++) {
    candidates.push(join(dir, '.env'))
    candidates.push(join(dir, '.output', '.env'))
    const parent = dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return [...new Set(candidates)]
}

// Charge le premier fichier trouvé dans process.env. Les valeurs du fichier
// écrasent l'environnement du processus pour les clés de la liste blanche :
// la source de vérité est le secret GitHub Actions, la rotation se fait en
// changeant le secret puis en relançant le pipeline. Retourne les noms des
// variables chargées (jamais leurs valeurs).
export function loadRuntimeEnv(cwd: string = process.cwd()): string[] {
  for (const path of runtimeEnvCandidates(cwd)) {
    if (!existsSync(path)) continue
    const parsed = parseRuntimeEnv(readFileSync(path, 'utf8'))
    const loaded: string[] = []
    for (const [key, value] of Object.entries(parsed)) {
      if (value === '') continue
      process.env[key] = value
      loaded.push(key)
    }
    return loaded
  }
  return []
}
