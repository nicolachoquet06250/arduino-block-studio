import { connectedAuthRedirect, internalOriginFromReferrer, planQuerySuffix } from '#shared/saas/authRedirect'

// Page de connexion / inscription visitée alors que la session est déjà
// active (SPEC-89) : on ne montre pas le formulaire, on redirige selon
// connectedAuthRedirect (destination explicite, plan présélectionné,
// page interne précédente, sinon home si le site vient d’être ouvert
// sur cette page). Session absente ou expirée : rien ne se passe, le
// formulaire reste affiché.
export async function redirectIfAlreadyConnected(query: Record<string, unknown>): Promise<boolean> {
  // Arrivée juste après une déconnexion explicite : montrer le
  // formulaire, ne jamais rebondir vers la page précédente même si la
  // session traîne encore côté navigateur.
  if (query.deconnecte) return false
  try {
    await $fetch('/api/auth/session')
  } catch {
    return false
  }
  // Navigation SPA (navigateTo, NuxtLink) : Vue Router conserve la page
  // précédente dans history.state.back. Chargement complet via un vrai
  // lien <a href> : c’est le referrer de même origine qui la donne.
  // Aucun des deux = ouverture directe du site sur cette page.
  const back = (window.history.state as { back?: unknown } | null)?.back
  const internalOrigin = typeof back === 'string' && back
    ? back
    : internalOriginFromReferrer(document.referrer, window.location.origin)
  const planSuffix = planQuerySuffix(query, '?')
  await navigateTo(connectedAuthRedirect({
    redirect: query.redirect,
    planTarget: planSuffix ? `/dashboard/abonnement${planSuffix}` : null,
    internalOrigin,
  }), { replace: true })
  return true
}
