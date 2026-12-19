import { describe, expect, it } from 'vitest'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { RUNTIME_ENV_KEYS, loadRuntimeEnv, parseRuntimeEnv } from '../../server/utils/runtimeEnv'
// @ts-expect-error script .mjs sans types, importé pour vérifier l'alignement
import { RUNTIME_ENV_KEYS as SCRIPT_KEYS, buildRuntimeEnv } from '../../scripts/generate-runtime-env.mjs'

// UNIT-SAAS-14 : variables runtime générées par le pipeline depuis les
// secrets GitHub Actions, chargées au démarrage du serveur construit.
describe('génération .env depuis les secrets (pipeline)', () => {
  it('les listes de clés script et serveur restent alignées', () => {
    expect(SCRIPT_KEYS).toEqual([...RUNTIME_ENV_KEYS])
    expect(RUNTIME_ENV_KEYS).not.toContain('NUXT_AUTH_DEV_MODE')
  })

  it('génère les variables présentes, omet les absentes, pose les défauts non secrets', () => {
    const { content, present, missing } = buildRuntimeEnv({
      NUXT_COGNITO_USER_POOL_ID: 'eu-west-3_factice',
      NUXT_STRIPE_SECRET_KEY: 'sk_test_factice',
      DATABASE_URL: 'mysql://factice',
    })
    expect(present).toContain('NUXT_COGNITO_USER_POOL_ID')
    expect(present).toContain('NUXT_DATABASE_URL') // repli sur DATABASE_URL
    expect(present).toContain('NUXT_COGNITO_REGION') // défaut eu-west-3
    expect(missing).toContain('NUXT_ABBY_API_KEY')
    expect(content).not.toContain('NUXT_ABBY_API_KEY=')
    expect(content).not.toContain('NUXT_AUTH_DEV_MODE')
  })

  it('aller-retour génération → parsing avec valeurs spéciales', () => {
    const tricky = 'a"b\\c#d e=f\nseconde ligne'
    const { content } = buildRuntimeEnv({ NUXT_ABBY_API_KEY: tricky, NUXT_SAAS_OWNER_EMAIL: 'nicolas@exemple.fr' })
    const parsed = parseRuntimeEnv(content)
    expect(parsed.NUXT_ABBY_API_KEY).toBe(tricky)
    expect(parsed.NUXT_SAAS_OWNER_EMAIL).toBe('nicolas@exemple.fr')
  })

  it('le parseur ignore commentaires et clés hors liste blanche', () => {
    const parsed = parseRuntimeEnv([
      '# commentaire',
      'NUXT_AUTH_DEV_MODE=true',
      'PATH=/usr/bin',
      "NUXT_COGNITO_REGION='eu-west-3'",
      'NUXT_STRIPE_TRIAL_DAYS=14',
    ].join('\n'))
    expect(parsed).toEqual({ NUXT_COGNITO_REGION: 'eu-west-3', NUXT_STRIPE_TRIAL_DAYS: '14' })
  })

  it('loadRuntimeEnv charge le fichier et écrase l’environnement du processus', () => {
    const dir = mkdtempSync(join(tmpdir(), 'abs-runtime-env-'))
    writeFileSync(join(dir, '.env'), 'NUXT_COGNITO_USER_POOL_ID="eu-west-3_depuis_fichier"\nNUXT_ABBY_API_KEY=""\n')
    const before = process.env.NUXT_COGNITO_USER_POOL_ID
    process.env.NUXT_COGNITO_USER_POOL_ID = 'ancienne_valeur'
    try {
      const loaded = loadRuntimeEnv(dir)
      expect(loaded).toEqual(['NUXT_COGNITO_USER_POOL_ID'])
      expect(process.env.NUXT_COGNITO_USER_POOL_ID).toBe('eu-west-3_depuis_fichier')
    } finally {
      if (before === undefined) delete process.env.NUXT_COGNITO_USER_POOL_ID
      else process.env.NUXT_COGNITO_USER_POOL_ID = before
    }
  })

  it('sans fichier, rien n’est chargé et rien ne casse', () => {
    const dir = mkdtempSync(join(tmpdir(), 'abs-runtime-env-vide-'))
    expect(loadRuntimeEnv(dir)).toEqual([])
  })
})
