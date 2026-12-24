import { createRateLimiter, extractInteractionText, GEMINI_API_REVISION, GEMINI_INTERACTIONS_ENDPOINT, GEMINI_MODEL } from './gemini'
import type { Row } from './store'

const limiter = createRateLimiter(12, 60_000)
const normal = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const markers = new Set('au à a en le la du des de rue boulevard avenue place chemin route allée impasse quai cours bis ter étage appartement bâtiment résidence apt chez habite adresse france'.split(' '))

// Le modèle classe les positions de mots masqués. Les valeurs sont reconstruites localement.
async function splitAddress(raw: string, key: string) {
  const tokens = raw.match(/[^\s,;]+|[,;]/g) ?? []
  const masked = tokens.map(token => {
    const word = token.toLowerCase()
    if (markers.has(word) || /^[,;]$/.test(word)) return word
    return /^\d{5}$/.test(word) ? 'CP' : /^\d+$/.test(word) ? 'NOMBRE' : 'MOT'
  })
  const response = await fetch(GEMINI_INTERACTIONS_ENDPOINT, {
    method: 'POST', signal: AbortSignal.timeout(3000),
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': GEMINI_API_REVISION },
    body: JSON.stringify({
      model: GEMINI_MODEL, store: false, input: JSON.stringify(masked),
      system_instruction: 'Adresse française masquée. Pour chaque jeton, dans le même ordre, donne une étiquette : rue (numéro inclus), complement, ville, cp ou autre (liaisons, ponctuation, pays).',
      generation_config: { max_output_tokens: 400 },
      response_format: { type: 'text', mime_type: 'application/json', schema: {
        type: 'object', properties: { labels: { type: 'array', items: { type: 'string', enum: ['rue', 'complement', 'ville', 'cp', 'autre'] } } }, required: ['labels'],
      } },
    }),
  })
  if (!response.ok) return
  const { labels } = JSON.parse(extractInteractionText(await response.json()))
  if (!Array.isArray(labels) || labels.length !== tokens.length) return
  const part = (field: string) => tokens.filter((_, i) => labels[i] === field).join(' ')
  return { street: part('rue'), city: part('ville'), extra: part('complement') }
}

async function lookup(url: URL) {
  const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
  if (!response.ok) throw new Error('Service géographique indisponible')
  return response.json()
}

export async function completeFrenchAddress(id: number, patch: Row, current: Row, key?: string) {
  const field = (name: string): string => (name in patch ? patch[name] : current[name]) || ''
  const raw = field('billingAddress')
  const city = field('billingCity')
  const postal = field('billingPostalCode')
  const freeText = /[,;]|\b\d{5}\b|\bhabite\b/i.test(raw) || (city && normal(raw).endsWith(' ' + normal(city)))
  if ((city && postal && !freeText) || (!raw && !city && !postal) || raw.length > 300 || !limiter.allow(String(id))) return
  try {
    if (!raw) {
      const url = new URL('https://geo.api.gouv.fr/communes')
      url.searchParams.set(city ? 'nom' : 'codePostal', city || postal)
      url.searchParams.set('fields', 'nom,codesPostaux')
      const communes = (await lookup(url)).filter((row: Row) => !city || normal(row.nom) === normal(city))
      if (communes.length !== 1) return
      if (!city && communes[0].codesPostaux.includes(postal)) patch.billingCity = communes[0].nom
      if (!postal && communes[0].codesPostaux.length === 1) patch.billingPostalCode = communes[0].codesPostaux[0]
      return
    }
    const parts = key ? await splitAddress(raw, key).catch(() => undefined) : undefined
    const code = postal || raw.match(/\b\d{5}\b/)?.[0]
    const matches = await addressMatches(raw, city, code, parts?.street || raw, city || parts?.city)
    const hit = matches[0]
    if (!hit?.exact || matches.some(m => m.city !== hit.city || m.postal !== hit.postal)) return
    if (!city) patch.billingCity = hit.city
    if (!postal) patch.billingPostalCode = hit.postal
    // Ne jamais supprimer un complément ou un autre détail non reconnu.
    const extra = parts?.extra || ''
    const remaining = normal(raw).replace(normal(hit.street), '').replace(normal(hit.city), '')
      .replace(hit.postal, '').replace(normal(extra), '').trim()
    if (/^(?:(?:j habite|au|a|en|france|adresse)\s*)*$/.test(remaining)
      && (!extra || (extra.length <= 190 && (!field('billingAddressLine2') || field('billingAddressLine2') === extra)))) {
      patch.billingAddress = hit.street
      if (extra) patch.billingAddressLine2 = extra
    }
  } catch { /* En cas d’indisponibilité, garder la saisie manuelle. */ }
}

const previewLimiter = createRateLimiter(40, 60_000)

// Recherche interactive sans sauvegarde, sans Stripe et sans appel au modèle.
export async function suggestFrenchAddress(id: number, body: Row) {
  const clean = (value: unknown) => typeof value === 'string' ? value.trim() : ''
  const raw = clean(body.street)
  const city = clean(body.city)
  const postal = clean(body.postal)
  if (raw.length < 5 || raw.length > 300 || city.length > 100 || postal.length > 20) return []
  if (!previewLimiter.allow(String(id))) throw createError({ statusCode: 429 })
  const code = postal || raw.match(/\b\d{5}\b/)?.[0]
  return addressMatches(raw, city, code)
}

async function addressMatches(raw: string, city: string, code?: string, line = raw, locality = city) {
  const url = new URL('https://data.geopf.fr/geocodage/search')
  const query = [line, ...[code, locality].filter(v => v && !(' ' + normal(line) + ' ').includes(' ' + normal(v) + ' '))].join(' ')
  url.searchParams.set('q', query)
  url.searchParams.set('index', 'address')
  url.searchParams.set('limit', '5')
  if (code) url.searchParams.set('postcode', code)
  const result = await lookup(url).catch(() => null)
  if (!Array.isArray(result?.features)) throw createError({ statusCode: 503 })
  const matches = []
  for (const { properties: p } of result.features) {
    if (!p || !['street', 'housenumber'].includes(p.type) || !(p.score >= 0.6)
      || typeof p.city !== 'string' || typeof p.name !== 'string' || !/^\d{5}$/.test(p.postcode)
      || (code && p.postcode !== code) || (city && normal(city) !== normal(p.city))) continue
    const input = ' ' + normal(raw) + ' '
    const street = normal(p.name)
    const exact = p.score >= 0.85 && input.includes(' ' + street + ' ')
      && (p.type === 'housenumber' || !/^\d/.test(normal(raw)))
      && (!!code || !!city || input.replace(' ' + street + ' ', ' ').includes(' ' + normal(p.city) + ' ')
        || normal(raw) === street)
    matches.push({ street: p.name, postal: p.postcode, city: p.city, exact })
  }
  // Un numéro exact prime sur une correspondance approximative de la voie.
  const exact = matches.filter(m => m.exact)
  return exact.length ? exact : matches
}
