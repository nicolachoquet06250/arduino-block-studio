---
id: "UNIT-FN-12"
titre: "Exigence de test — executes setup function calls with parameter values and stops at return"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — executes setup function calls with parameter values and stops at return

## Contexte

Scénario de validation des fonctions utilisateur, onglets, paramètres, appels et Return dans ArduinoBlock Studio.

## Objectifs

Valider le scénario automatisé « executes setup function calls with parameter values and stops at return ».

## Description

### Exigence vérifiable

Le code doit satisfaire « executes setup function calls with parameter values and stops at return » conformément aux spécifications SPEC-39 à SPEC-44.

### Implémentation du test

- Fichier de test : [`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts)
- Nom / identification : `executes setup function calls with parameter values and stops at return`
- Classification : Vitest / unité
- Préconditions : application ou stores initialisés dans le scénario.
- Résultat attendu : les assertions de ce cas sont satisfaites.

### Traçabilité

L'exigence correspond à un seul test nommé `executes setup function calls with parameter values and stops at return` dans le fichier source lié.

## Contraintes et limites

Les tests n'effectuent pas de compilation sur un microcontrôleur Arduino réel.

## Validation

Exécuter `npm run test:unit` puis `npm run test:requirements:check`.

## Références

[`tests/unit/functions.test.ts`](../../tests/unit/functions.test.ts) · [Index](README.md) · [SPEC-39](../specifications/39-onglets-fonctions.md)
