---
id: "SPEC-STARTUP-LOADING"
titre: "Écran de chargement initial — Arduino Block Studio"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-16"
---

# Écran de chargement initial — Arduino Block Studio

## Contexte

Les premières ressources Nuxt et les pages éditeur/documentation en client-only peuvent nécessiter plus de 1 000 ms. Le HTML servi fournit une interface visuelle cohérente en attendant l'initialisation.

## Objectifs

Présenter le pictogramme officiel, le nom « Arduino Block » puis « Studio » sur une deuxième ligne, avec une barre de chargement centrée. Éviter le clignotement à connexion rapide, sans ralentir les connexions lentes.

## Description

### Comportement

- Le DOM initial servi pour les routes client-only (`/editor/`, `/docs/`, `ssr: false`) contient l'overlay plein écran et son CSS critique, depuis [app/spa-loading-template.html](../../app/spa-loading-template.html) : il est visible avant les téléchargements JavaScript et CSS.
- Le pictogramme réutilise `public/brand/pictogramme.webp`, servi à la racine (`/brand/pictogramme.webp`).
- Le splash est servi dans la racine `#__nuxt`, que Vue vide au montage client-only : [app/plugins/app-loading.client.ts](../../app/plugins/app-loading.client.ts) le déplace sous `<body>` avant le montage pour qu'il survive jusqu'à la durée minimale, puis le masque une fois l'app montée.
- Le temps initial est mémorisé lorsque le DOM de l'overlay est parsé.
- [app/pages/editor.vue](../../app/pages/editor.vue) et [app/pages/docs/[[...slug]].vue](../../app/pages/docs/[[...slug]].vue) sont les routes client-only concernées ; la landing SSR n'affiche pas ce splash.
- [app/services/appLoading.ts](../../app/services/appLoading.ts) ne retire l'écran que lorsque **l'application Vue est montée**, que l'événement `window.load` a été émis (images/ressources initiales comprises), que `document.fonts.ready` est résolue et que **1 000 ms minimum** se sont écoulées depuis l'affichage du splash.
- L'écran est ensuite masqué et retiré du DOM après une courte transition. Si le chargement réel dure plus de 1 000 ms, aucune temporisation supplémentaire n'est ajoutée.
- La barre indéterminée est animée en CSS (sans inventer un pourcentage). En cas d'erreur de démarrage interceptée, un message et un bouton « Réessayer » remplacent l'attente infinie.

### Données et règles métier

Aucune donnée métier n'est affectée : le blocage est limité au chargement initial et à la route de documentation visitée.

### Erreurs et cas limites

Pour les préférences `prefers-reduced-motion`, les animations/transitions sont désactivées sans changer le délai minimal. La progression reste indéterminée, même si l'initialisation est plus lente.

## Contraintes et limites

Les chargements utilisateurs ultérieurs (compilation, simulateur, navigation interne sans rechargement) ne déclenchent pas cet écran. Les améliorations de syntaxe asynchrones facultatives des documents ne bloquent pas la lecture.

## Validation

Tests unitaires : borne de 1 000 ms, ressources lentes, état d'erreur. E2E : éditeur et documentation en Chromium. CI : vérification de traçabilité, build, tests et couverture.

## Références

[app/spa-loading-template.html](../../app/spa-loading-template.html) · [app/plugins/app-loading.client.ts](../../app/plugins/app-loading.client.ts) · [app/services/appLoading.ts](../../app/services/appLoading.ts) · [AppHeader](../../app/components/AppHeader.vue)
