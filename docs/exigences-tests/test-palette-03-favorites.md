---
id: "TEST-PALETTE-03"
titre: "Exigence de test — expands families and manages persistent favorites independently from block cards"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — expands families and manages persistent favorites independently from block cards

## Contexte

Nouvelle navigation hiérarchique de la palette d'ArduinoBlock Studio.

## Objectifs

Vérifier le dépliage des familles et la persistance des favoris. Le raccourci « Favoris » doit fermer le panneau de gestion et afficher les blocs choisis avec leurs attributs de couleur.

## Description

### Exigence vérifiable

Le cas `expands families and manages persistent favorites independently from block cards` du test de composants doit réussir dans l'environnement Vitest avec jsdom.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `expands families and manages persistent favorites independently from block cards`
- Classification : Test de composants Vue
- Préconditions : store Pinia initialisé avec une application montée si nécessaire
- Résultat attendu : toutes les assertions du test associé sont vérifiées.

### Traçabilité

Une exigence, un test, un fichier de traçabilité.

## Contraintes et limites

La validation visuelle multi-navigateurs et les interactions tactiles réelles ne sont pas couvertes par ce test de composant.

## Validation

Exécuter `npm run test:components`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [SPEC-02](../specifications/02-palette-categories.md)
