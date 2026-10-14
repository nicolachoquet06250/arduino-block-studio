---
id: "COMP-SYMBOL-04"
titre: "Exigence de test — component: no declared symbols disables usage and reference selectors"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — component: no declared symbols disables usage and reference selectors

## Contexte

Exigence de non-régression associée au test Vitest « component: no declared symbols disables usage and reference selectors ».

## Objectifs

Valider automatiquement : component: no declared symbols disables usage and reference selectors.

## Description

### Exigence vérifiable

L'éditeur doit satisfaire « component: no declared symbols disables usage and reference selectors ». Cette exigence couvre le modèle conditionnel `if → elseif* → else?` ou la sélection contrôlée de variables/constantes déclarées en mode Utilisation.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: no declared symbols disables usage and reference selectors`
- Classification : Vitest / composant
- Préconditions : nouveau store Pinia initialisé pour chaque scénario.
- Résultat attendu : toutes les assertions du scénario passent.

### Traçabilité

Une exigence = un scénario nommé dans `tests/components/interactions.test.ts`.

## Contraintes et limites

Les tests navigateur et la compilation Arduino matérielle restent couverts par des validations distinctes.

## Validation

Exécuter `npm run test:components`, puis `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Index des exigences](README.md)
