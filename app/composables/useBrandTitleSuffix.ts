import { computed, inject, provide, onMounted, onScopeDispose, ref, watch, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { normalizeTitleSuffix } from '#shared/saas/titleSuffix'

interface BrandSession {
  user?: { titleSuffix?: string | null }
  classBrand?: { titleSuffix: string | null, expiresAt: string } | null
}

// Un salon sans suffixe masque également le suffixe personnel.
function displayedSuffix(session?: BrandSession | null) {
  return normalizeTitleSuffix((session?.classBrand ?? session?.user)?.titleSuffix)
}

// État partagé uniquement dans le navigateur. Les requêtes SSR lisent leur propre session.
const brandKey: InjectionKey<ComputedRef<string | null>> = Symbol('brandSuffix')
const titleSuffix = ref<string | null>(null)
let consumers = 0
let generation = 0
let inFlight = false
let timer: ReturnType<typeof setTimeout> | undefined
let expiry: ReturnType<typeof setTimeout> | undefined
let current: BrandSession | null = null

function applySession(session: BrandSession | null) {
  generation++
  inFlight = false
  clearTimeout(timer)
  clearTimeout(expiry)
  current = session && { user: { titleSuffix: session.user?.titleSuffix }, classBrand: session.classBrand }
  titleSuffix.value = displayedSuffix(session)
  if (!session?.classBrand || !consumers) return

  // Réagir à la fermeture ou au changement de marque même dans un éditeur déjà ouvert.
  const remaining = Date.parse(session.classBrand.expiresAt) - Date.now()
  if (!(remaining > 0)) {
    titleSuffix.value = normalizeTitleSuffix(session.user?.titleSuffix)
    return
  }
  expiry = setTimeout(() => {
    applySession({ user: current?.user })
    void refresh()
  }, remaining)
  if (remaining > 15000) timer = setTimeout(refresh, 15000)
}

export function clearBrandTitleSuffix() {
  applySession(null)
}

async function refresh() {
  if (inFlight) return
  inFlight = true
  const request = generation
  try {
    const session = await $fetch<BrandSession>('/api/auth/session')
    if (request === generation) applySession(session)
  } catch (error: any) {
    if (request !== generation) return
    if (error?.response?.status === 401) clearBrandTitleSuffix()
    else applySession(current)
  }
}

export function useBrandTitleSuffix(session?: Ref<BrandSession | null>) {
  const parent = inject(brandKey, null)
  if (parent) return parent
  const mounted = ref(false)
  const suffix = computed(() => mounted.value ? titleSuffix.value : displayedSuffix(session?.value))
  if (session) provide(brandKey, suffix)
  onMounted(() => {
    mounted.value = true
    if (++consumers === 1) {
      window.addEventListener('focus', refresh)
      if (!session?.value) void refresh()
    }
    if (session?.value) applySession(session.value)
  })
  if (session) watch(session, value => {
    if (mounted.value) applySession(value)
  })
  onScopeDispose(() => {
    if (!mounted.value || --consumers) return
    window.removeEventListener('focus', refresh)
    clearBrandTitleSuffix()
  })
  return suffix
}
