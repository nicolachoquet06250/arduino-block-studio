// Le HTML du dashboard inclut le profil, les projets et les factures de la session.
export default defineEventHandler(event => {
  if (/^\/(?:dashboard|admin|api\/(?:auth|me|admin))(?:\/|$)/.test(getRequestURL(event).pathname))
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
})
