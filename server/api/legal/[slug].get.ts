// Page légale publiée (SPEC-84) : public, jamais le brouillon.
import { isLegalSlug } from '#shared/saas/legalPages'
import { saasConfig } from '../../utils/saasConfig'
import { getPublishedLegalPage } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug') ?? ''
  if (!isLegalSlug(slug))
    throw createError({ statusCode: 404, statusMessage: 'Page légale inconnue.' })
  const page = await getPublishedLegalPage(saasConfig(event), slug)
  setResponseHeader(event, 'cache-control', 'public, max-age=60')
  return { page }
})
