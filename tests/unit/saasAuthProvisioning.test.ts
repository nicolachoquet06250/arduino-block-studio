import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SaasConfig } from '../../server/utils/saasConfig'
import { AuthError, COGNITO_CONFIG_MESSAGE, authConfirm, authLogin, authRegister, cognitoUserMessage, sanitizeAwsMessage } from '../../server/utils/cognito'
import { completeFrenchAddress, suggestFrenchAddress } from '../../server/utils/frenchAddress'
import { saveBillingProfile } from '../../server/utils/stripeProfile'
import { provisionVerifiedSession } from '../../server/utils/session'
import { ensureUserWithStatus, getUserByStripeCustomer, linkStripeCustomer, getAdmin, getSubscription, listAdmins, listPlans, listSubscriptions, listUsers } from '../../server/utils/store'

// SPEC-74 (2026-12-18) : création du profil base à la première connexion
// vérifiée, idempotente en concurrence, propriétaire par email, logs
// Cognito structurés sans fuite de secret. Valeurs factices uniquement.
;(globalThis as any).createError = (o: any) => Object.assign(new Error(o.statusMessage), o)
// Mot de passe de démonstration construit, jamais en clair (GitGuardian).
const devPassword = (label: string) => `${label}!${2026}`
const fakeClientSecret = ['secret', 'client', 'factice'].join('-')
const devConfig = (ownerEmail = '') => ({ authDevMode: true, databaseUrl: '', ownerEmail } as SaasConfig)
const cognitoConfig = () => ({
  authDevMode: false, databaseUrl: '', ownerEmail: '',
  cognitoRegion: 'eu-west-3', cognitoUserPoolId: 'eu-west-3_test', cognitoClientId: 'client-test',
  cognitoClientSecret: fakeClientSecret,
} as SaasConfig)
const planCode = async (c: SaasConfig, userId: number) => {
  const [plans, sub] = await Promise.all([listPlans(c), getSubscription(c, userId)])
  return plans.find(p => p.id === sub?.planId)?.code
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('provisionnement à la première connexion vérifiée', () => {
  it('UNIT-SAAS-AUTH-01: connexion sans ligne base, profil créé Découverte et session OK', async () => {
    const c = devConfig()
    const email = `provision-${Date.now()}@exemple.fr`
    await authRegister(c, email, devPassword('Eleve'), 'Élève Provision')
    await authConfirm(c, email, '123456')
    // Aucune ligne base avant la connexion vérifiée (l'inscription ne crée rien).
    expect((await listUsers(c)).some(u => u.email === email)).toBe(false)
    const login = await authLogin(c, email, devPassword('Eleve'))
    expect(login.kind).toBe('tokens')
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const first = await provisionVerifiedSession(c, (login as any).tokens)
    expect(first.created).toBe(true)
    expect(first.user.email).toBe(email)
    expect(first.user.displayName).toBe('Élève Provision')
    expect(first.isOwner).toBe(false)
    expect(await planCode(c, first.user.id)).toBe('decouverte')
    // Journalisation de la création, sans email ni sub.
    const logs = info.mock.calls.map(call => String(call[0]))
    expect(logs.some(l => l.includes('saas.user.provisioned'))).toBe(true)
    expect(logs.join(' ')).not.toContain(email)
    // Reconnexion : même profil, aucun doublon.
    const again = await provisionVerifiedSession(c, (login as any).tokens)
    expect(again.created).toBe(false)
    expect(again.user.id).toBe(first.user.id)
    expect((await listUsers(c)).filter(u => u.email === email)).toHaveLength(1)
    expect((await listSubscriptions(c)).filter(s => s.userId === first.user.id)).toHaveLength(1)
  })

  it('UNIT-SAAS-AUTH-10: création du client Stripe et reprise après indisponibilité', async () => {
    const c = { ...devConfig(), stripeSecretKey: 'factice' }
    const stripe = vi.fn().mockResolvedValueOnce(Response.json({ id: 'cus_first' }))
      .mockRejectedValueOnce(new Error('indisponible'))
      .mockResolvedValueOnce(Response.json({ id: 'cus_retry', address: { country: 'FR' } }))
    vi.stubGlobal('fetch', stripe)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const login = async (label: string) => {
      const email = label + '-' + Date.now() + '@exemple.fr'
      await authRegister(c, email, devPassword('Eleve'), 'Élève Stripe')
      await authConfirm(c, email, '123456')
      const result = await authLogin(c, email, devPassword('Eleve'))
      if (result.kind !== 'tokens') throw new Error('Connexion refusée')
      return result.tokens
    }
    const tokens = await login('premier')
    expect(stripe).not.toHaveBeenCalled()
    const first = await provisionVerifiedSession(c, tokens)
    expect(first.user.stripeCustomerId).toBe('cus_first')
    expect((await getUserByStripeCustomer(c, 'cus_first'))?.id).toBe(first.user.id)
    expect(stripe.mock.calls[0]![0]).toBe('https://api.stripe.com/v1/customers')
    const body = new URLSearchParams(stripe.mock.calls[0]![1].body)
    expect(body.get('email')).toBe(first.user.email)
    expect(body.get('address[country]')).toBe('FR')
    expect(body.get('preferred_locales[0]')).toBe('fr')
    expect(body.get('metadata[user_id]')).toBe(String(first.user.id))
    expect(await linkStripeCustomer(c, first.user.id, 'cus_concurrent')).toBe('cus_first')
    expect((await provisionVerifiedSession(c, tokens)).user.stripeCustomerId).toBe('cus_first')
    expect(stripe).toHaveBeenCalledTimes(1)

    const other = await login('reprise')
    const pending = await provisionVerifiedSession(c, other)
    expect(pending.created).toBe(true)
    expect(pending.user.stripeCustomerId).toBeFalsy()
    expect(warn.mock.calls.flat().join(' ')).not.toContain(pending.user.email)
    // Le premier POST a pu réussir côté Stripe malgré la perte de la réponse.
    stripe.mockResolvedValueOnce(Response.json({ id: 'cus_retry', address: { country: 'FR' } }))
    const saved = await saveBillingProfile(c, pending.user.id, {
      displayName: 'Nouveau nom', billingName: 'Collège du Port',
    })
    expect(stripe.mock.calls[2]![1].body).toBe(stripe.mock.calls[1]![1].body)
    expect(stripe.mock.calls[3]![0]).toBe('https://api.stripe.com/v1/customers/cus_retry')
    expect(new URLSearchParams(stripe.mock.calls[3]![1].body).get('name')).toBe('Collège du Port')
    expect(saved.billingSyncPending).toBe(false)
    expect((await provisionVerifiedSession(c, other)).user.stripeCustomerId).toBe('cus_retry')
    expect(stripe).toHaveBeenCalledTimes(4)
    const keys = stripe.mock.calls.map(([, options]) => options.headers['Idempotency-Key'])
    expect(keys[1]).toBeTruthy()
    expect(keys[1]).toBe(keys[2])
    expect(keys[0]).not.toBe(keys[1])
  })

  it('UNIT-SAAS-AUTH-11: reprise du profil Stripe et protection des références fiscales externes', async () => {
    const c = { ...devConfig(), stripeSecretKey: 'factice' }
    const email = 'facture-' + Date.now() + '@exemple.fr'
    await authRegister(c, email, devPassword('Eleve'), 'Camille')
    await authConfirm(c, email, '123456')
    const login = await authLogin(c, email, devPassword('Eleve'))
    if (login.kind !== 'tokens') throw new Error('Connexion refusée')
    const customer = { id: 'cus_profile', address: { country: 'FR' } }
    const first = { id: 'txi_first', type: 'eu_vat', value: 'FR12345678901' }
    const next = { id: 'txi_next', type: 'eu_vat', value: 'FR12345678902' }
    const outside = { id: 'txi_external', type: 'eu_vat', value: 'FR12345678903' }
    const stripe = vi.fn()
    const reply = (...responses: unknown[]) => responses.forEach(data => stripe.mockResolvedValueOnce(Response.json(data)))
    reply(customer)
    vi.stubGlobal('fetch', stripe)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { user } = await provisionVerifiedSession(c, login.tokens)
    await saveBillingProfile(c, user.id, { themePreference: 'clair', stripeCustomerId: 'cus_other' })
    expect(stripe).toHaveBeenCalledTimes(1)
    stripe.mockRejectedValueOnce(new Error(email))
    const pending = await saveBillingProfile(c, user.id, {
      billingName: 'École', billingAddress: '1 rue du Port', billingCity: 'Lille', billingPostalCode: '59000', billingVatNumber: 'fr 12345678901',
    })
    expect(pending.billingSyncPending).toBe(true)
    expect(pending.user?.billingName).toBe('École')
    expect(pending.user?.stripeBillingRevision).toBeTruthy()
    expect(warn.mock.calls.flat().join(' ')).not.toContain(email)
    const addressed = { ...customer, address: { line1: '1 rue du Port', city: 'Lille', postal_code: '59000', country: 'FR' } }
    reply(addressed, { data: [outside] }, first)
    await provisionVerifiedSession(c, login.tokens)
    expect(stripe.mock.calls[2]![0]).toBe('https://api.stripe.com/v1/customers/cus_profile')
    const form = new URLSearchParams(stripe.mock.calls[2]![1].body)
    expect(form.get('address[line1]')).toBe('1 rue du Port')
    expect(form.get('name')).toBe('École')
    expect(form.get('email')).toBe(email)
    expect(stripe.mock.calls[4]![1].body).toBe('type=eu_vat&value=' + first.value)
    expect((await getUserByStripeCustomer(c, customer.id))?.stripeBillingRevision).toBeNull()

    reply(addressed, { data: [outside, first] }, next)
    stripe.mockRejectedValueOnce(new Error('interruption'))
    const partial = await saveBillingProfile(c, user.id, { billingVatNumber: next.value })
    expect(partial.user?.stripeTaxIds).toEqual([first.id, next.id])
    reply(addressed, { data: [outside, first, next] }, { deleted: true })
    await provisionVerifiedSession(c, login.tokens)
    expect((await getUserByStripeCustomer(c, customer.id))?.stripeTaxIds).toEqual([next.id])
    reply(customer, { data: [outside, next] }, { deleted: true })
    const cleared = await saveBillingProfile(c, user.id, { billingName: '', billingAddress: '', billingCity: '', billingPostalCode: '', billingVatNumber: '' })
    expect(cleared.billingSyncPending).toBe(false)
    expect(cleared.user?.stripeTaxIds).toEqual([])
    const reset = new URLSearchParams(stripe.mock.calls.at(-3)![1].body)
    expect(reset.get('address[line1]')).toBe('')
    expect(reset.get('name')).toBe('Camille')
    const deletions = stripe.mock.calls.filter(([, options]) => options.method === 'DELETE')
    expect(deletions.map(([url]) => url.split('/').pop())).toEqual([first.id, first.id, next.id])
  })

  it('UNIT-SAAS-AUTH-12: adresse Stripe structurée et confirmation avant acquittement', async () => {
    const c = { ...devConfig(), stripeSecretKey: 'factice' }
    const { user } = await ensureUserWithStatus(c, 'adresse-test', 'adresse@exemple.fr', 'Adresse')
    const customer = { id: 'cus_address' }
    await linkStripeCustomer(c, user.id, customer.id)
    const address = { line1: '1 rue du Port', line2: 'Appt 2', postal_code: '01000', city: 'Bourg-en-Bresse', country: 'FR' }
    const stripe = vi.fn().mockResolvedValueOnce(Response.json(customer))
      .mockResolvedValueOnce(Response.json({ ...customer, address }))
      .mockResolvedValueOnce(Response.json({ ...customer, address: { state: 'Externe', country: 'FR' } }))
    vi.stubGlobal('fetch', stripe)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fields = { billingAddress: address.line1, billingAddressLine2: address.line2, billingPostalCode: address.postal_code,
      billingCity: address.city, billingCountry: 'DE' }
    const missing = await saveBillingProfile(c, user.id, fields)
    expect(missing.billingSyncPending).toBe(true)
    expect(missing.user?.stripeBillingRevision).toBeTruthy()
    const saved = await saveBillingProfile(c, user.id, fields)
    expect(saved.billingSyncPending).toBe(false)
    const form = new URLSearchParams(stripe.mock.calls[1]![1].body)
    for (const [key, value] of Object.entries(address)) expect(form.get('address[' + key + ']')).toBe(value)
    const cleared = await saveBillingProfile(c, user.id, Object.fromEntries(Object.keys(fields).map(k => [k, ''])))
    expect(cleared.billingSyncPending).toBe(false)
    const reset = new URLSearchParams(stripe.mock.calls[2]![1].body)
    for (const key of Object.keys(address)) expect(reset.get('address[' + key + ']')).toBe(key === 'country' ? 'FR' : '')
    expect(reset.has('address[state]')).toBe(false)
    expect(cleared.user?.billingCountry).toBe('FR')
    expect(form.get('preferred_locales[0]')).toBe('fr')
  })

  it('UNIT-SAAS-AUTH-13: découpage masqué et résolution des coordonnées françaises', async () => {
    const hit = { type: 'housenumber', name: '8 Boulevard du Port', city: 'Amiens', postcode: '80000', score: 0.97 }
    const labels = ['autre', 'autre', 'rue', 'rue', 'rue', 'rue', 'cp', 'ville']
    const response = { steps: [{ type: 'model_output', content: [{ type: 'text', text: JSON.stringify({ labels }) }] }] }
    const api = vi.fn().mockResolvedValueOnce(Response.json(response))
      .mockResolvedValueOnce(Response.json({ features: [{ properties: hit }] }))
      .mockRejectedValueOnce(new Error('quota'))
      .mockResolvedValueOnce(Response.json({ features: [{ properties: hit }] }))
      .mockResolvedValueOnce(Response.json([{ nom: 'A' }, { nom: 'B' }]))
    vi.stubGlobal('fetch', api)
    const patch = { billingAddress: 'J’habite au 8 boulevard du Port 80000 Amiens' }
    await completeFrenchAddress(10001, patch, {}, 'factice')
    expect(patch).toMatchObject({ billingAddress: hit.name, billingCity: 'Amiens', billingPostalCode: '80000' })
    expect(api.mock.calls[0]![1].body).not.toMatch(/80000|Amiens|Port/)
    expect(api.mock.calls[1]![0].hostname).toBe('data.geopf.fr')
    const partial = { billingAddress: hit.name, billingCity: 'AMIENS' }
    await completeFrenchAddress(10001, partial, {}, 'factice')
    expect(partial).toMatchObject({ billingCity: 'AMIENS', billingPostalCode: '80000' })
    const ambiguous = { billingPostalCode: '01000' }
    await completeFrenchAddress(10001, ambiguous, {})
    expect(ambiguous).not.toHaveProperty('billingCity')
    await completeFrenchAddress(10001, partial, {}, 'factice')
    expect(api).toHaveBeenCalledTimes(5)
    api.mockResolvedValueOnce(Response.json({ features: [{ properties: hit }, { properties: { ...hit, city: 'Cergy', postcode: '95000' } }] }))
    const results = await suggestFrenchAddress(10001, { street: hit.name })
    const streetOnly = { billingAddress: hit.name }
    api.mockResolvedValueOnce(Response.json({ features: [{ properties: hit }, { properties: { ...hit, city: 'Cergy', postcode: '95000' } }] }))
    await completeFrenchAddress(10001, streetOnly, {})
    expect(streetOnly).toEqual({ billingAddress: hit.name })
    api.mockResolvedValueOnce(Response.json({ features: [{ properties: hit }] }))
    await completeFrenchAddress(10001, streetOnly, {})
    expect(streetOnly).toMatchObject({ billingCity: 'Amiens', billingPostalCode: '80000' })
    expect(results.map(r => r.city)).toEqual(['Amiens', 'Cergy'])
    api.mockResolvedValueOnce(Response.json({ features: [{ properties: hit }] }))
    expect(await suggestFrenchAddress(10001, { street: hit.name, city: 'Lille' })).toEqual([])
  })

  it('UNIT-SAAS-AUTH-02: connexions simultanées sans doublon utilisateur ni abonnement', async () => {
    const c = devConfig()
    const email = `concurrence-${Date.now()}@exemple.fr`
    const results = await Promise.all(Array.from({ length: 10 }, () =>
      ensureUserWithStatus(c, 'sub-concurrence', email, 'Concurrent Test')))
    expect(new Set(results.map(r => r.user.id)).size).toBe(1)
    expect(results.filter(r => r.created)).toHaveLength(1)
    expect((await listUsers(c)).filter(u => u.cognitoSub === 'sub-concurrence')).toHaveLength(1)
    expect((await listSubscriptions(c)).filter(s => s.userId === results[0]!.user.id)).toHaveLength(1)
    expect(await planCode(c, results[0]!.user.id)).toBe('decouverte')
  })

  it('UNIT-SAAS-AUTH-03: propriétaire reconnu par email dès la création à la volée', async () => {
    const email = `patron-${Date.now()}@exemple.fr`
    const c = devConfig(`  ${email.toUpperCase()}\n`)
    const results = await Promise.all(Array.from({ length: 5 }, () =>
      ensureUserWithStatus(c, 'sub-patron-provision', email, 'Patron Provision')))
    expect(results.filter(r => r.created)).toHaveLength(1)
    const user = results[0]!.user
    expect(await planCode(c, user.id)).toBe('classe_pro')
    const sub = await getSubscription(c, user.id)
    expect(sub?.billingPeriod).toBe('interne')
    expect((await getAdmin(c, user.id))?.role).toBe('proprietaire')
    expect((await listAdmins(c)).filter(a => a.userId === user.id)).toHaveLength(1)
    expect((await listSubscriptions(c)).filter(s => s.userId === user.id)).toHaveLength(1)
  })

  it('UNIT-SAAS-AUTH-04: jamais de création sans authentification vérifiée serveur', async () => {
    const c = devConfig()
    const before = (await listUsers(c)).length
    await expect(provisionVerifiedSession(c, {
      accessToken: 'dev-access.inconnu', idToken: 'dev-id.inconnu', refreshToken: 'dev-refresh.inconnu', expiresIn: 3600,
    })).rejects.toMatchObject({ statusCode: 401 })
    expect((await listUsers(c)).length).toBe(before)
  })
})

describe('logs Cognito structurés sans fuite', () => {
  it('UNIT-SAAS-AUTH-05: erreur Cognito journalisée opération/statut/code/message sanitisé', async () => {
    const password = `${['MotDePasse', 'Factice'].join('')}!${42}`
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: any) => {
      const body = JSON.parse(init.body)
      return {
        ok: false, status: 400,
        json: async () => ({
          __type: 'com.amazonaws.cognito.identity.idp.model#InvalidParameterException',
          message: `Invalid email address format for ${body.Username}. password=${body.Password} SecretHash=${body.SecretHash} token=${['entete', 'charge', 'signaturefactice'].join('.')} ${'x'.repeat(400)}`,
        }),
      }
    }))
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const err: any = await authRegister(cognitoConfig(), 'pas-un-email', password, 'Test').catch(e => e)
    expect(err).toBeInstanceOf(AuthError)
    expect(err.code).toBe('InvalidParameterException')
    expect(err.httpStatus).toBe(400)
    // Message utilisateur affiné, jamais le texte AWS brut.
    expect(err.message).toBe('Adresse email invalide, vérifiez son format.')
    expect(error).toHaveBeenCalledTimes(1)
    const line = String(error.mock.calls[0]![0])
    const log = JSON.parse(line)
    expect(log).toMatchObject({ event: 'cognito.error', operation: 'SignUp', httpStatus: 400, awsCode: 'InvalidParameterException' })
    expect(log.awsMessage).toContain('Invalid email address format')
    expect(log.awsMessage.length).toBeLessThanOrEqual(300)
    for (const secret of [password, fakeClientSecret, 'pas-un-email', 'signaturefactice'])
      expect(line).not.toContain(secret)
    expect(line).not.toMatch(/SecretHash=[A-Za-z0-9+/=]{8,}/)
  })

  it('UNIT-SAAS-AUTH-06: panne réseau Cognito journalisée et message indisponible', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error(`fetch failed token=${['abc123', 'secret'].join('')}`) }))
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const err: any = await authLogin(cognitoConfig(), 'eleve@exemple.fr', devPassword('Eleve')).catch(e => e)
    expect(err).toBeInstanceOf(AuthError)
    expect(err.code).toBe('CognitoUnavailableException')
    expect(err.message).toContain('temporairement indisponible')
    const log = JSON.parse(String(error.mock.calls[0]![0]))
    expect(log).toMatchObject({ event: 'cognito.error', operation: 'InitiateAuth', httpStatus: null, awsCode: 'NetworkError' })
    expect(JSON.stringify(log)).not.toContain(['abc123', 'secret'].join(''))
    expect(JSON.stringify(log)).not.toContain(devPassword('Eleve'))
  })

  it('UNIT-SAAS-AUTH-07: affinage sûr des messages et assainissement tronqué', () => {
    expect(cognitoUserMessage('InvalidParameterException', 'Username should be either an email or a phone number.'))
      .toBe('Adresse email invalide, vérifiez son format.')
    expect(cognitoUserMessage('InvalidPasswordException', 'Password must have uppercase characters and numeric characters'))
      .toBe('Mot de passe trop faible : il faut une majuscule, un chiffre.')
    expect(cognitoUserMessage('InvalidParameterException', 'User pool client does not exist.'))
      .toBe(COGNITO_CONFIG_MESSAGE)
    expect(cognitoUserMessage('NotAuthorizedException', 'Incorrect username or password.'))
      .toBe('Email ou mot de passe incorrect.')
    const sanitized = sanitizeAwsMessage(`a@b.fr ${'y'.repeat(500)}`)
    expect(sanitized).not.toContain('a@b.fr')
    expect(sanitized.length).toBeLessThanOrEqual(300)
  })
})

describe('mapping erreurs Cognito : configuration contre politique mot de passe', () => {
  it('UNIT-SAAS-AUTH-08: flux non activé et erreurs de configuration jamais présentés comme un mot de passe invalide', () => {
    // Cas exact staging 2026-12-18 (connexion, pool staging).
    const exact = cognitoUserMessage('InvalidParameterException', 'USER_PASSWORD_AUTH flow not enabled for this client', 'InitiateAuth')
    expect(exact).toBe(COGNITO_CONFIG_MESSAGE)
    expect(exact).not.toContain('8 caractères minimum')
    expect(exact).not.toContain('USER_PASSWORD_AUTH')
    // Même famille : refresh, SRP, client inconnu, secret hash, inscription interdite.
    for (const [message, operation] of [
      ['REFRESH_TOKEN_AUTH flow not enabled for this client', 'InitiateAuth'],
      ['USER_SRP_AUTH flow not enabled for this client', 'InitiateAuth'],
      ['Password authentication is not enabled for this client', 'InitiateAuth'],
      ['User pool client does not exist.', 'SignUp'],
      ['Unable to verify secret hash for client', 'InitiateAuth'],
      ['SignUp is not permitted for this user pool', 'SignUp'],
    ] as const)
      expect(cognitoUserMessage('InvalidParameterException', message, operation)).toBe(COGNITO_CONFIG_MESSAGE)
    // À la connexion, le seul mot « password » ne suffit jamais.
    expect(cognitoUserMessage('InvalidParameterException', 'Invalid password parameter', 'InitiateAuth'))
      .not.toContain('8 caractères minimum')
    // Vraie politique : InvalidPasswordException, ou message AWS de politique
    // sur une opération qui définit le mot de passe.
    expect(cognitoUserMessage('InvalidPasswordException', 'Password did not conform with policy: Password not long enough', 'SignUp'))
      .toContain('Mot de passe trop faible')
    expect(cognitoUserMessage('InvalidParameterException', 'Password did not conform with policy: Password must have uppercase characters', 'SignUp'))
      .toContain('Mot de passe invalide : 8 caractères minimum')
    expect(cognitoUserMessage('InvalidParameterException', 'Password must have numeric characters', 'ConfirmForgotPassword'))
      .toContain('Mot de passe invalide : 8 caractères minimum')
    expect(cognitoUserMessage('InvalidParameterException', 'Password not long enough', 'ChangePassword'))
      .toContain('Mot de passe invalide : 8 caractères minimum')
    // Inscription : les autres motifs restent inchangés.
    expect(cognitoUserMessage('InvalidParameterException', 'Invalid email address format.', 'SignUp'))
      .toBe('Adresse email invalide, vérifiez son format.')
    expect(cognitoUserMessage('UsernameExistsException', 'User already exists', 'SignUp'))
      .toBe('Un compte existe déjà avec cet email.')
  })

  it('UNIT-SAAS-AUTH-09: connexion flux désactivé et inscription mot de passe faible via fetch factice', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    // Connexion : réponse AWS exacte de l'incident staging.
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: false, status: 400,
      json: async () => ({
        __type: 'com.amazonaws.cognito.identity.idp.model#InvalidParameterException',
        message: 'USER_PASSWORD_AUTH flow not enabled for this client',
      }),
    })))
    const loginErr: any = await authLogin(cognitoConfig(), 'eleve@exemple.fr', devPassword('Eleve')).catch(e => e)
    expect(loginErr).toBeInstanceOf(AuthError)
    expect(loginErr.code).toBe('InvalidParameterException')
    expect(loginErr.message).toBe(COGNITO_CONFIG_MESSAGE)
    expect(loginErr.message).not.toContain('8 caractères minimum')
    const loginLog = JSON.parse(String(error.mock.calls.at(-1)![0]))
    expect(loginLog).toMatchObject({
      event: 'cognito.error', operation: 'InitiateAuth', httpStatus: 400,
      awsCode: 'InvalidParameterException', awsMessage: 'USER_PASSWORD_AUTH flow not enabled for this client',
    })
    // Inscription : vraie politique mot de passe, message détaillé conservé.
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: false, status: 400,
      json: async () => ({
        __type: 'com.amazonaws.cognito.identity.idp.model#InvalidPasswordException',
        message: 'Password did not conform with policy: Password must have uppercase characters and numeric characters',
      }),
    })))
    const registerErr: any = await authRegister(cognitoConfig(), 'eleve@exemple.fr', devPassword('faible'), 'Élève').catch(e => e)
    expect(registerErr.code).toBe('InvalidPasswordException')
    expect(registerErr.message).toBe('Mot de passe trop faible : il faut une majuscule, un chiffre.')
    const registerLog = JSON.parse(String(error.mock.calls.at(-1)![0]))
    expect(registerLog).toMatchObject({ event: 'cognito.error', operation: 'SignUp', awsCode: 'InvalidPasswordException' })
  })
})
