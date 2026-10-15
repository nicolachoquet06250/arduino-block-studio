---
id: "COMP-FN-02"
titre: "Exigence de test — component: function call selector dynamically reflects the selected function parameters"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — component: function call selector dynamically reflects the selected function parameters

## Contexte

Scénario de validation des fonctions utilisateur, onglets, paramètres, appels et Return dans ArduinoBlock Studio.

## Objectifs

Valider le scénario automatisé « component: function call selector dynamically reflects the selected function parameters ».

## Description

### Exigence vérifiable

Le code doit satisfaire « component: function call selector dynamically reflects the selected function parameters » conformément aux spécifications SPEC-39 à SPEC-44.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: function call selector dynamically reflects the selected function parameters`
- Classification : Vitest / composant
- Préconditions : application ou stores initialisés dans le scénario.
- Résultat attendu : les assertions de ce cas sont satisfaites.

### Traçabilité

L'exigence correspond à un seul test nommé `component: function call selector dynamically reflects the selected function parameters` dans le fichier source lié.

## Contraintes et limites

Les tests n'effectuent pas de compilation sur un microcontrôleur Arduino réel.

## Validation

Exécuter `npm run test:components` puis `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Index](README.md) · [SPEC-39](../specifications/39-onglets-fonctions.md)
