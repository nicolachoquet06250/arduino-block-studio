---
id: "COMP-BLOCK-DELETE-RESPONSIVE-01"
titre: "Exigence de test — affiche la suppression individuelle sur tablette et mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — affiche la suppression individuelle sur tablette et mobile

## Contexte

Le bouton de suppression des blocs ne doit pas dépendre du survol de la souris.

## Objectifs

Préserver l'action de suppression individuelle sur écran tactile immédiatement après le bouton C++.

## Description

### Exigence vérifiable

La croix rouge reste accessible sur les interfaces mobile et tablette et retire uniquement son bloc.

### Scénario de test

- Fichier de test : [`tests/components/blockDeleteResponsive.test.ts`](../../tests/components/blockDeleteResponsive.test.ts)
- Nom / identification : `supprime un seul bloc via la croix sans déclencher le glisser-déposer`
- Préconditions : deux blocs dans le workspace.
- Résultat attendu : la croix est la prochaine action après le C++ et seul le bloc sélectionné est supprimé.

## Contraintes et limites

Le bouton reste utilisable sans hover et sans déclencher le drag tactile.

## Validation

`npm run test:components`, `npm run test:requirements:check` et `npm run test:e2e`.

## Références

[Spécification](../specifications/03-creation-suppression.md) · [Test](../../tests/components/blockDeleteResponsive.test.ts)
