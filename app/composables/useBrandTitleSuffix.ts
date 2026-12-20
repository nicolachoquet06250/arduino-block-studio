import { onMounted, ref, type Ref } from 'vue'
import { normalizeTitleSuffix } from '#shared/saas/titleSuffix'

// Suffixe du titre produit du compte connecté (SPEC-91), partagé par
// tous les headers/footers de la page : un seul appel
// /api/auth/session, état module (jamais muté côté serveur : le
// remplissage se fait en onMounted, donc aucun risque de fuite entre
// utilisateurs en SSR). Le serveur ne renvoie le suffixe que si le
// plan y donne droit (Classe & Pro / propriétaire) ; déconnecté ou
// plan inférieur = null, header sans tiret. Le dashboard, rendu en
// SSR, passe le suffixe en prop (déjà présent dans le HTML initial)
// et met cet état à jour après enregistrement dans les Préférences.
const titleSuffix = ref<string | null>(null)
let loaded = false
let inFlight: Promise<void> | null = null

export function setBrandTitleSuffix(value: string | null | undefined): void {
  titleSuffix.value = normalizeTitleSuffix(value)
  loaded = true
}

export function clearBrandTitleSuffix(): void {
  titleSuffix.value = null
  loaded = false
  inFlight = null
}

export async function refreshBrandTitleSuffix(force = false): Promise<void> {
  if (loaded && !force) return
  inFlight ??= (async () => {
    try {
      const session: any = await $fetch('/api/auth/session')
      titleSuffix.value = normalizeTitleSuffix(session?.user?.titleSuffix)
    } catch {
      titleSuffix.value = null
    } finally {
      loaded = true
      inFlight = null
    }
  })()
  return inFlight
}

export function useBrandTitleSuffix(): Ref<string | null> {
  onMounted(() => { void refreshBrandTitleSuffix() })
  return titleSuffix
}
