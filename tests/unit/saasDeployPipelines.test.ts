import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
// @ts-expect-error script .mjs sans types, importé pour tester la génération .env
import { buildRuntimeEnv } from '../../scripts/generate-runtime-env.mjs'

// UNIT-SAAS-DEPLOY : deux pipelines manuels de déploiement (staging /
// production) + pipeline automatique checks-only (ADR-0034 amendé,
// décision Nicolas 2026-12-18). Les tests lisent les workflows préparés
// dans ci/ : ils passent même si .github/workflows/ contient encore
// l'ancien fichier, en attendant la copie par Nicolas (ci/README.md).
// Hors commentaires : les en-têtes citent les noms à titre documentaire.
function readWorkflow(path: string): string {
  return readFileSync(path, 'utf8').split('\n')
    .filter(line => !line.trimStart().startsWith('#')).join('\n')
}
const auto = readWorkflow('ci/saas-nuxt4.yml')
const staging = readWorkflow('ci/deploy-staging.yml')
const production = readWorkflow('ci/deploy-production.yml')
const manuals = [
  { env: 'staging', workflow: staging },
  { env: 'production', workflow: production },
]

// Exactement les secrets à poser par Nicolas dans chaque environnement
// (liste du 2026-12-18 + NUXT_GEMINI_API_KEY du 2026-12-19 +
// NUXT_AWS_ACCESS_KEY_ID / NUXT_AWS_SECRET_ACCESS_KEY du 2026-12-19
// SPEC-86 synchronisation rôles/groupes Cognito, identique
// staging/production) : ni DATABASE_URL sans préfixe NUXT_, ni Price
// ID Stripe.
const EXPECTED_SECRETS = [
  'ALWAYSDATA_API_TOKEN', 'ALWAYSDATA_SITE_ID',
  'NUXT_ABBY_API_KEY', 'NUXT_ABBY_BASE_URL', 'NUXT_ABBY_VAT_CODE',
  'NUXT_AWS_ACCESS_KEY_ID', 'NUXT_AWS_SECRET_ACCESS_KEY',
  'NUXT_COGNITO_CLIENT_ID', 'NUXT_COGNITO_CLIENT_SECRET',
  'NUXT_COGNITO_REGION', 'NUXT_COGNITO_USER_POOL_ID',
  'NUXT_DATABASE_URL', 'NUXT_GEMINI_API_KEY', 'NUXT_PUBLIC_APP_ORIGIN',
  'NUXT_SAAS_OWNER_EMAIL',
  'NUXT_STRIPE_SECRET_KEY', 'NUXT_STRIPE_TRIAL_DAYS', 'NUXT_STRIPE_WEBHOOK_SECRET',
  'SSH_HOST', 'SSH_PASSWORD', 'SSH_PORT', 'SSH_TARGET_DIR', 'SSH_USER',
]

function referencedSecrets(workflow: string): string[] {
  return [...new Set([...workflow.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]))].sort()
}

describe('pipelines de déploiement manuels staging / production', () => {
  it('nettoie uniquement .output avant le build Nuxt en CI', () => {
    const script = 'ci/clean-nuxt-output.mjs'
    const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
    expect(scripts.prebuild).toBe(`node ${script} && npm run prepare:compiler`)

    const root = mkdtempSync(join(tmpdir(), 'nuxt-prebuild-'))
    const run = (CI: string) => execFileSync(process.execPath, [script], {
      cwd: root, env: { ...process.env, CI },
    })
    try {
      mkdirSync(join(root, 'ci'))
      copyFileSync(script, join(root, script))
      const output = join(root, '.output')
      mkdirSync(join(output, 'public', '_nuxt'), { recursive: true })
      const asset = join(output, 'public', '_nuxt', 'ancien.css')
      writeFileSync(asset, 'ancien')
      writeFileSync(join(root, '.env'), 'exemple')

      run('false')
      expect(existsSync(asset)).toBe(true)
      run('true')
      expect(existsSync(output)).toBe(false)
      run('true') // Un runner neuf peut démarrer sans .output.
      expect(readFileSync(join(root, '.env'), 'utf8')).toBe('exemple')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('pipeline automatique push et PR checks et e2e sans déploiement', () => {
    expect(auto).toContain('push:')
    expect(auto).toContain('pull_request:')
    expect(auto).toContain('branches: [feat/saas-nuxt4]')
    expect(auto).toContain('npm run typecheck')
    expect(auto).toContain('npm run test:unit')
    expect(auto).toContain('npm run build')
    expect(auto).toContain('playwright test')
    // Aucun déploiement : pas de jobs migrate/deploy/route, pas
    // d'environnement, aucun secret ni variable d'environnement, pas de
    // tag, pas de transfert ni de redémarrage.
    expect(auto).not.toMatch(/^ {2}(migrate|deploy|route):/m)
    expect(auto).not.toContain('environment:')
    expect(auto).not.toContain('secrets.')
    expect(auto).not.toContain('vars.')
    expect(auto).not.toContain('tags:')
    expect(auto).not.toContain('workflow_dispatch')
    expect(auto).not.toContain('scp-action')
    expect(auto).not.toContain('db:migrate')
    expect(auto).not.toContain('api.alwaysdata.com')
  })

  it('pipeline staging manuel uniquement sur environnement staging', () => {
    expect(staging).toContain('name: Déployer staging')
    expect(staging).toContain('workflow_dispatch:')
    expect(staging).not.toMatch(/^ {2}(push|pull_request):/m)
    expect(staging).not.toContain('tags:')
    // migrate et deploy déclarent l'environnement staging, et lui seul.
    expect(staging.match(/environment: staging/g)).toHaveLength(2)
    expect(staging).not.toContain('environment: production')
    expect(staging).toContain('DEPLOY_ENVIRONMENT: staging')
    expect(staging).toContain('refs/heads/feat/saas-nuxt4')
  })

  it('pipeline production manuel uniquement sur environnement production', () => {
    expect(production).toContain('name: Déployer production')
    expect(production).toContain('workflow_dispatch:')
    expect(production).not.toMatch(/^ {2}(push|pull_request):/m)
    expect(production).not.toContain('tags:')
    expect(production.match(/environment: production/g)).toHaveLength(2)
    expect(production).not.toContain('environment: staging')
    expect(production).toContain('DEPLOY_ENVIRONMENT: production')
    expect(production).toContain('refs/heads/feat/saas-nuxt4')
  })

  it('secrets exacts des environnements sans secret prefixe ni price id', () => {
    for (const { workflow } of manuals) {
      expect(referencedSecrets(workflow)).toEqual(EXPECTED_SECRETS)
      expect(workflow).not.toContain('secrets.STAGING_')
      expect(workflow).not.toContain('secrets.PRODUCTION_')
      expect(workflow).not.toContain('NUXT_STRIPE_PRICE_')
      // SPEC-86 : les identifiants IAM admin Cognito sont mappés vers
      // le .env runtime (synchronisation rôle <-> groupe).
      expect(workflow).toContain('NUXT_AWS_ACCESS_KEY_ID: ${{ secrets.NUXT_AWS_ACCESS_KEY_ID }}')
      expect(workflow).toContain('NUXT_AWS_SECRET_ACCESS_KEY: ${{ secrets.NUXT_AWS_SECRET_ACCESS_KEY }}')
      expect(workflow).not.toContain('SAAS_STAGING_DEPLOY_ENABLED')
    }
    expect(EXPECTED_SECRETS).toHaveLength(23)
  })

  it('gate SAAS_DEPLOY_ENABLED lue comme variable de environnement', () => {
    for (const { workflow } of manuals) {
      // Lue par une étape gate dans migrate et dans deploy, jamais dans
      // le if: d'un job (variables d'environnement non garanties là).
      expect(workflow.match(/vars\.SAAS_DEPLOY_ENABLED/g)).toHaveLength(2)
      expect(workflow).not.toMatch(/if:[^\n]*vars\.SAAS_DEPLOY_ENABLED/)
      expect(workflow.match(/steps\.gate\.outputs\.enabled == 'true'/g)!.length).toBeGreaterThan(2)
    }
  })

  it('migrations et secrets indispensables nommes avant transfert', () => {
    for (const { env, workflow } of manuals) {
      expect(workflow).toContain('npm run db:migrate')
      expect(workflow).toContain(`Secret NUXT_DATABASE_URL absent dans l'environnement ${env}`)
      // Indispensables vérifiés avant le transfert scp, origine exigée
      // depuis l'environnement, échec nommé sans repli.
      const checkAt = workflow.indexOf('Vérifier les secrets indispensables')
      const scpAt = workflow.indexOf('scp-action')
      expect(checkAt).toBeGreaterThan(-1)
      expect(scpAt).toBeGreaterThan(checkAt)
      for (const name of ['SSH_HOST', 'SSH_USER', 'SSH_PASSWORD', 'SSH_TARGET_DIR',
        'ALWAYSDATA_API_TOKEN', 'ALWAYSDATA_SITE_ID', 'NUXT_DATABASE_URL',
        'NUXT_PUBLIC_APP_ORIGIN']) {
        expect(workflow).toContain(name)
      }
      expect(workflow).toContain('aucun repli')
      // deploy attend checks, e2e et migrate (migration en échec =
      // déploiement bloqué).
      expect(workflow).toContain('needs: [checks, e2e, migrate]')
      expect(workflow).toContain('needs: [checks, e2e]')
    }
  })

  it('génération env staging sans origine dédiée omet l origine de production', () => {
    const stagingEnv = buildRuntimeEnv({ DEPLOY_ENVIRONMENT: 'staging' })
    expect(stagingEnv.missing).toContain('NUXT_PUBLIC_APP_ORIGIN')
    expect(stagingEnv.content).not.toContain('arduino-block-studio.nicolas-choquet.fr')
    const productionEnv = buildRuntimeEnv({ DEPLOY_ENVIRONMENT: 'production' })
    expect(productionEnv.present).toContain('NUXT_PUBLIC_APP_ORIGIN')
  })

  it('déploiement Alwaysdata scp env chmod 600 et restart api', () => {
    for (const { env, workflow } of manuals) {
      expect(workflow).toContain('npm run typecheck')
      expect(workflow).toContain('npm run test:unit')
      expect(workflow).toContain('npm run test:components')
      expect(workflow).toContain('npm run build')
      expect(workflow).toContain('playwright test')
      expect(workflow).toContain(`name: saas-output-${env}`)
      expect(workflow).toContain('node scripts/generate-runtime-env.mjs .env')
      expect(workflow).toContain("source: '.output,.env'")
      expect(workflow).toContain('chmod 600')
      expect(workflow).toContain('https://api.alwaysdata.com/v1/site/')
      expect(workflow).toContain(`group: deploy-${env}`)
      expect(workflow).toContain('cancel-in-progress: false')
    }
  })

  it('installation Chromium Playwright retentee trois fois avant echec', () => {
    // 2026-12-21, run Déployer staging #26 sur f08ed54 : le step
    // « npx playwright install --with-deps chromium » a échoué en 9 s
    // alors que le même commit passait 12 min plus tôt (apt/CDN
    // transitoire), bloquant build, e2e, migrations et déploiement.
    // Les trois workflows retentent donc l'installation, échec nommé
    // après la troisième tentative.
    for (const workflow of [auto, staging, production]) {
      expect(workflow).toContain('Installer Chromium Playwright (3 tentatives)')
      expect(workflow).toContain('for attempt in 1 2 3; do')
      expect(workflow).toContain('if npx playwright install --with-deps chromium; then')
      expect(workflow).toContain('a échoué 3 fois')
    }
  })

  it('aucun routage par tag ni script de sélection environnement', () => {
    // Le routage par tag est abandonné : script supprimé, aucun des
    // trois workflows ne le référence ni ne route par tag/job route.
    expect(existsSync('scripts/select-deploy-environment.mjs')).toBe(false)
    for (const workflow of [auto, staging, production]) {
      expect(workflow).not.toContain('select-deploy-environment')
      expect(workflow).not.toContain('needs.route')
      expect(workflow).not.toMatch(/^ {2}route:/m)
    }
    // Symétrie des deux pipelines manuels : identiques au nom de
    // l'environnement près (duplication assumée, ADR-0034 amendé).
    const normalize = (w: string) => w.replaceAll('staging', 'ENV').replaceAll('production', 'ENV')
    expect(normalize(staging)).toBe(normalize(production))
  })
})
