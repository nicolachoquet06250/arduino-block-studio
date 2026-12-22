---
id: "E2E-D32"
titre: "Exigence de test — desktop palette slide and editor expansion"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — desktop palette slide and editor expansion

## Contexte

Sur desktop, la palette doit disparaître par translation et la zone d'édition doit occuper son espace libéré.

## Objectifs

Contrôler la géométrie réelle des panneaux, la visibilité du bouton et la conservation des onglets de fonctions.

## Description

Le bouton de retour au programme depuis la recherche referme la palette et restitue toute la largeur du canevas.

### Exigence vérifiable

La palette démarre fermée avec l'éditeur aligné au bord gauche ; une ouverture la fait entrer par translation et réduit l'éditeur de 340 px, puis une fermeture libère toute la marge gauche. Une nouvelle ouverture restaure les dimensions initiales et les blocs.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `desktop palette slides away and the editor fills the vacated space`
- Classification : E2E Playwright Chromium desktop
- Préconditions : viewport desktop 1440 × 900, application démarrée
- Résultat attendu : panneau initialement absent visuellement, espace éditeur élargi, ouverture et fermeture animées, palette fonctionnelle.

## Contraintes et limites

Le cas se concentre sur desktop. Les scénarios responsive existants couvrent l'ouverture en surimpression sur tablette/mobile.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D32"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [SPEC-02](../specifications/02-palette-categories.md)
