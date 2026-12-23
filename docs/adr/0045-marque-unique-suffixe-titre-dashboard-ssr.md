---
id: "ADR-0045"
titre: "Marque unique BrandMark, suffixe du titre en base réservé Classe & Pro, dashboard SSR via useRequestFetch"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-23"
---

# Marque unique, suffixe du titre et dashboard SSR

## Contexte

Demandes Nicolas du 2026-12-20 (même taille de logo/titre partout,
suffixe « - ICARE » dynamique en Classe & Pro, onglets du dashboard
en SSR) : [SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md).
La marque était définie trois fois (éditeur/docs, landing, shell
SaaS) avec des tailles et un suffixe codé en dur divergents ; le
dashboard chargeait ses données en `onMounted` malgré une coquille
SSR.

## Objectifs

Une seule source de géométrie de marque, un droit de plan vérifié
serveur pour le suffixe, et un premier rendu du dashboard déjà
rempli sans fuite de données entre utilisateurs.

## Description

### Décision constatée

- **Marque unique**. Tous les en-têtes de marque utilisent
  `app/components/BrandMark.vue`. Le composant conserve le pictogramme
  même quand une page personnalise le texte dans son emplacement Vue.
  La documentation y place le titre et son sous-titre. Comme sur
  l’accueil et les abonnements, le pictogramme y mesure 44 × 44 px
  à toutes les largeurs. Les en-têtes compacts passent à 36 × 36 px
  jusqu’à 800 px de large. Les tailles de texte figurent dans la SPEC-91.
- **Suffixe en base** : `users.title_suffix` nullable (migration
  Drizzle `0010`), préférence du compte comme le thème, éditée en
  Préférences. Droit décidé par le plan réel côté serveur
  (`shared/saas/titleSuffix.ts` : Classe & Pro ou propriétaire) à
  l'écriture (403 Découverte/Maker) et à la lecture (la session
  n'expose le suffixe que s'il est dû). Affichage partagé par
  `app/composables/useBrandTitleSuffix.ts` (état module rempli
  uniquement côté client, jamais muté en SSR) ou par prop quand la
  page connaît déjà la session (dashboard SSR).
- **Dashboard SSR** : `useAsyncData` + `useRequestFetch()` dans
  `app/pages/dashboard.vue` récupèrent les données de tous les
  onglets pendant le rendu serveur, cookies transmis à l'API
  interne qui revérifie la session à chaque appel. Payload propre à
  la réponse, aucun cache inter-utilisateurs ; hydratation sans
  second appel (`getCachedData` limité à la cause `initial`),
  navigation client ultérieure rechargée. Redirections
  (canonique, déconnecté, onglet classe non éligible) côté serveur.

### Marque du salon actif

La session expose une marque temporaire distincte du profil. Le serveur lit la participation non quittée, contrôle son statut et son échéance et applique les droits du créateur identifié par `class_sessions.created_by_user_id`. Il utilise le profil propre de ce créateur, même si celui-ci participe à une autre classe. Cette résolution évite les héritages en cascade et les écritures à annuler au départ. Seuls le suffixe et l’échéance sont partagés.

### Conséquences

- Le HTML initial de chaque onglet contient son contenu, le suffixe applicable
  et le thème du compte : aucun chargement ni flash visible.
- Coût : le rendu serveur du dashboard appelle l'API interne
  (session, overview, projets, factures, abonnement, classes,
  CGV) en parallèle ; chaque appel revérifie l'identité.
- Hors dashboard, le suffixe suit la lecture de session client
  (éditeur/documentation client-only, home) ; la géométrie de la
  marque est fixe dès le premier rendu partout.

### Autres options

- Suffixe en `localStorage` : rejeté, non persisté par compte, non
  contrôlable par plan, incohérent entre appareils.
- Suffixe par classe plutôt que par compte : rejeté, la demande
  vise le titre du compte connecté (header/footer), pas une classe.
- SSR par middleware ou endpoint dashboard agrégé dédié : rejeté
  pour ce lot, les endpoints existants revérifient déjà session et
  droits ; un agrégat dupliquerait leurs règles.
- Garder les tailles `clamp()` de la landing comme référence :
  rejeté, incompatibles avec les headers compacts éditeur/docs
  (56 px) ; la référence retenue (44/17, 36/14) tient partout.

## Contraintes et limites

Aucun `.github/workflows/*` touché, `main` gelée, déploiement
manuel par Nicolas (migration `0010` appliquée par le script de
migration existant). L'administration reste en chargement client.

## Validation

`UNIT-SAAS-SUFFIXE-01` à `05`, `COMP-SAAS-SUFFIXE-01` à `04`,
`E2E-SAAS-52` (HTML initial par onglet, suffixe, effacement) et
`E2E-SAAS-53` (tailles mesurées par page, refus Maker), suites
complètes et CI de la PR #112.

## Références

[SPEC-91](../specifications/91-marque-unique-suffixe-titre-dashboard-ssr.md) ·
[ADR-0024](0024-nuxt4-full-stack-saas.md) ·
[ADR-0026](0026-mysql-alwaysdata-drizzle.md) ·
[Index](../README.md)
