---
id: "TEST-PALETTE-02"
titre: "Exigence de test — searches globally by title, keyword, accent and category irrespective of current selection"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — searches globally by title, keyword, accent and category irrespective of current selection

## Contexte

Nouvelle navigation hiérarchique de la palette d'ArduinoBlock Studio.

## Objectifs

Vérifier les recherches « LED », « PWM », « I²C » et « moteur », les libellés interpolés et la recherche avec plusieurs mots dans le désordre. S’assurer que le raccourci « Logique » efface la recherche et affiche les conditions. Contrôler le message d’absence de résultat puis le retour à la catégorie après effacement.

## Description

### Exigence vérifiable

Le cas `searches globally by title, keyword, accent and category irrespective of current selection` du test de composants doit réussir dans l'environnement Vitest avec jsdom.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `searches globally by title, keyword, accent and category irrespective of current selection`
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
