---
id: "SPEC-STARTUP-LOADING"
titre: "Écran de chargement initial — Arduino Block Studio"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Écran de chargement initial — Arduino Block Studio

## Contexte

Les premières ressources Vue/Vite et les pages de documentation chargées dynamiquement peuvent nécessiter plus de 1 000 ms. La page HTML fournit une interface visuelle cohérente en attendant l'initialisation.

## Objectifs

Présenter le pictogramme officiel, le nom « Arduino Block » puis « Studio » sur une deuxième ligne, avec une barre de chargement centrée. Éviter le clignotement à connexion rapide, sans ralentir les connexions lentes.

## Description

### Comportement

- Le DOM initial d'[index.html](../../index.html) contient l'overlay plein écran et son CSS critique : il est visible avant les téléchargements JavaScript et CSS.
- Le pictogramme réutilise `public/brand/pictogramme.webp` ; le chemin passe par `%BASE_URL%` pour la publication dans `/arduino-block-studio/`.
- Le temps initial est mémorisé lorsque le DOM de l'overlay est parsé.
- [src/main.ts](../../src/main.ts) monte l'éditeur ou attend l'import puis monte `DocsPage`.
- [src/services/appLoading.ts](../../src/services/appLoading.ts) ne retire l'écran que lorsque **l'application Vue est montée**, que l'événement `window.load` a été émis (images/ressources initiales comprises), que `document.fonts.ready` est résolue et que **1 000 ms minimum** se sont écoulées depuis l'affichage du splash.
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

[index.html](../../index.html) · [src/main.ts](../../src/main.ts) · [src/services/appLoading.ts](../../src/services/appLoading.ts) · [AppHeader](../../src/components/AppHeader.vue)
