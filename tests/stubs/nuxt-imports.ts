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
import { ref } from 'vue'
// PricingSection lit /api/pricing en SSR ; hors Nuxt, repli valeurs proposées.
export function useFetch<T>(_url: string, opts?: { default?: () => T }) {
  return { data: ref(opts?.default ? opts.default() : null) }
}
