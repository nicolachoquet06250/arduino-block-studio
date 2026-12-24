// Image locale d'une page légale (SPEC-84) : publique uniquement si une
// page publiée la référence ; sinon aperçu réservé au propriétaire et au Super admin Readonly
// (brouillon en cours d'édition), 404 pour tout le monde d'autre.
import { saasConfig } from '../../utils/saasConfig'
import { requireAdmin } from '../../utils/session'
import { getLegalImage, legalImageIsPublished } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0)
    throw createError({ statusCode: 404, statusMessage: 'Image introuvable.' })
  const c = saasConfig(event)
  const image = await getLegalImage(c, id).catch(() => null)
  if (!image) throw createError({ statusCode: 404, statusMessage: 'Image introuvable.' })
  const published = await legalImageIsPublished(c, id)
  if (!published) {
    // Aperçu brouillon : propriétaire uniquement, refus silencieux sinon.
    try { await requireAdmin(event, 'legal_consult') }
    catch { throw createError({ statusCode: 404, statusMessage: 'Image introuvable.' }) }
  }
  setResponseHeader(event, 'content-type', image.mimeType)
  setResponseHeader(event, 'content-length', image.data.length)
  setResponseHeader(event, 'x-content-type-options', 'nosniff')
  setResponseHeader(event, 'content-security-policy', "default-src 'none'; sandbox")
  setResponseHeader(event, 'cache-control', published ? 'public, max-age=86400' : 'private, no-store')
  return image.data
})
