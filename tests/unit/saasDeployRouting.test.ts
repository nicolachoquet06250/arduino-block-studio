import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
// @ts-expect-error script .mjs sans types, importé pour tester le routage
import { selectDeployEnvironment } from '../../scripts/select-deploy-environment.mjs'
// @ts-expect-error script .mjs sans types, importé pour tester la génération .env
import { buildRuntimeEnv } from '../../scripts/generate-runtime-env.mjs'

// UNIT-SAAS-DEPLOY : routage staging/production par tag (ADR-0034).
describe('routage déploiement par tag (staging / production)', () => {
  it('push branche sans tag déploie en production', () => {
    expect(selectDeployEnvironment({
      eventName: 'push', ref: 'refs/heads/feat/saas-nuxt4', tagsAtSha: [],
    }).environment).toBe('production')
  })

  it('push du tag staging sur la branche déploie en staging', () => {
    expect(selectDeployEnvironment({
      eventName: 'push', ref: 'refs/tags/staging', tagsAtSha: ['staging'], isOnSaasBranch: true,
    }).environment).toBe('staging')
  })

  it('push branche avec tag staging sur le commit ne déploie pas en production', () => {
    const result = selectDeployEnvironment({
      eventName: 'push', ref: 'refs/heads/feat/saas-nuxt4', tagsAtSha: ['staging'],
    })
    expect(result.environment).toBe('none')
    expect(result.reason).toContain('staging')
  })

  it('push branche avec un autre tag sur le commit ne déploie rien', () => {
    expect(selectDeployEnvironment({
      eventName: 'push', ref: 'refs/heads/feat/saas-nuxt4', tagsAtSha: ['v1.2.3'],
    }).environment).toBe('none')
  })

  it('push d un tag différent de staging ne déploie rien', () => {
    expect(selectDeployEnvironment({
      eventName: 'push', ref: 'refs/tags/v1.2.3', tagsAtSha: ['v1.2.3'],
    }).environment).toBe('none')
  })

  it('tag staging hors branche feat/saas-nuxt4 ne déploie rien', () => {
    expect(selectDeployEnvironment({
      eventName: 'push', ref: 'refs/tags/staging', tagsAtSha: ['staging'], isOnSaasBranch: false,
    }).environment).toBe('none')
  })

  it('pull request et autre branche ne déploient rien', () => {
    expect(selectDeployEnvironment({
      eventName: 'pull_request', ref: 'refs/pull/112/merge', tagsAtSha: [],
    }).environment).toBe('none')
    expect(selectDeployEnvironment({
      eventName: 'push', ref: 'refs/heads/main', tagsAtSha: [],
    }).environment).toBe('none')
  })

  it('génération env staging sans origine dédiée omet l origine de production', () => {
    const staging = buildRuntimeEnv({ DEPLOY_ENVIRONMENT: 'staging' })
    expect(staging.missing).toContain('NUXT_PUBLIC_APP_ORIGIN')
    expect(staging.content).not.toContain('arduino-block-studio.nicolas-choquet.fr')
    const production = buildRuntimeEnv({})
    expect(production.present).toContain('NUXT_PUBLIC_APP_ORIGIN')
  })

  it('workflow ci utilise les environnements GitHub sans secret prefixe', () => {
    const workflow = readFileSync('ci/saas-nuxt4.yml', 'utf8')
    // migrate et deploy déclarent l'environnement routé (staging ou
    // production) : seuls ces jobs voient les secrets d'environnement.
    expect(workflow.match(/environment: \$\{\{ needs\.route\.outputs\.environment \}\}/g)).toHaveLength(2)
    // Aucun secret préfixé, aucune variable d'activation staging séparée.
    expect(workflow).not.toContain('secrets.STAGING_')
    expect(workflow).not.toContain('SAAS_STAGING_DEPLOY_ENABLED')
    // Exactement les secrets posés par Nicolas dans chaque environnement
    // (liste du 2026-12-18, identique staging/production) : ni
    // DATABASE_URL sans préfixe NUXT_, ni Price ID Stripe, ni NUXT_AWS_*.
    const referenced = [...new Set([...workflow.matchAll(/secrets\.([A-Z_]+)/g)].map(m => m[1]))].sort()
    expect(referenced).toEqual([
      'ALWAYSDATA_API_TOKEN', 'ALWAYSDATA_SITE_ID',
      'NUXT_ABBY_API_KEY', 'NUXT_ABBY_BASE_URL', 'NUXT_ABBY_VAT_CODE',
      'NUXT_COGNITO_CLIENT_ID', 'NUXT_COGNITO_CLIENT_SECRET',
      'NUXT_COGNITO_REGION', 'NUXT_COGNITO_USER_POOL_ID',
      'NUXT_DATABASE_URL', 'NUXT_PUBLIC_APP_ORIGIN', 'NUXT_SAAS_OWNER_EMAIL',
      'NUXT_STRIPE_SECRET_KEY', 'NUXT_STRIPE_TRIAL_DAYS', 'NUXT_STRIPE_WEBHOOK_SECRET',
      'SSH_HOST', 'SSH_PASSWORD', 'SSH_PORT', 'SSH_TARGET_DIR', 'SSH_USER',
    ])
    // SAAS_DEPLOY_ENABLED est la variable de l'environnement cible, lue
    // par une étape gate dans chaque job (pas dans le if: du job).
    expect(workflow.match(/vars\.SAAS_DEPLOY_ENABLED/g)).toHaveLength(2)
    expect(workflow).not.toMatch(/if:[^\n]*vars\.SAAS_DEPLOY_ENABLED/)
    expect(workflow).toContain('aucun repli')
  })
})
