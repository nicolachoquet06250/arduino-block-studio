---
id: "TEST-PALETTE-02"
titre: "Exigence de test — searches globally by title, keyword, accent and category irrespective of current selection"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — searches globally by title, keyword, accent and category irrespective of current selection

## Contexte

Nouvelle navigation hiérarchique de la palette d'ArduinoBlock Studio.

## Objectifs

Vérifier la recherche de PWM, I²C et moteur, l’absence de résultat et le retour à la catégorie. Le raccourci E/S efface la recherche active et affiche le bloc Configurer Broche avec ses valeurs par défaut.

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
