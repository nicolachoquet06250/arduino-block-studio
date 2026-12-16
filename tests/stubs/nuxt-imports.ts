// Stub Vitest de #imports : les pages Nuxt importent useRoute/useSeoMeta
// depuis #imports ; hors Nuxt, on les branche sur window.location.
export function useSeoMeta(_meta: Record<string, unknown>): void {}

export function useRoute() {
  const url = new URL(window.location.href)
  const slug = url.pathname.replace(/^\/docs\/?/, '').replace(/\/$/, '')
  return {
    path: url.pathname,
    query: Object.fromEntries(url.searchParams.entries()),
    params: { slug: slug ? slug.split('/') : [] as string[] },
  }
}
