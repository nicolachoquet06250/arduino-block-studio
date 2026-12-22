---
id: "TEST-U287"
titre: Exigence de test - COMP-SHELL-01 sidebar menthe fond uni titre 34
type: "specification"
statut: "implémenté"
mise_a_jour: 2026-12-22
---

# Exigence de test — COMP-SHELL-01 sidebar menthe fond uni titre 34

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-SHELL-01 sidebar menthe fond uni titre 34

## Objectifs

Vérifier automatiquement le comportement : COMP-SHELL-01 sidebar menthe fond uni titre 34

## Description

### Exigence vérifiable

Le test **TEST-U287** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/shellCorrection.test.ts`](../../tests/components/shellCorrection.test.ts)
- Nom / identification : `COMP-SHELL-01 sidebar menthe fond uni titre 34`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Le contenu du shell a un fond uni. Les titres des pages publiques mesurent 34 px sur ordinateur. Le menu latéral client utilise `--abs-sidebar-client`.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/shellCorrection.test.ts` et contrôler le cas `COMP-SHELL-01 sidebar menthe fond uni titre 34

## Références

[`tests/components/shellCorrection.test.ts`](../../tests/components/shellCorrection.test.ts) · [Index des exigences](README.md)
