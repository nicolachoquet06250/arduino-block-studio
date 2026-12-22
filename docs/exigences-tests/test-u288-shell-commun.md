---
id: "TEST-U288"
titre: Exigence de test - COMP-SHELL-02 admin clair bandeau jaune pale structure
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-SHELL-02 admin clair bandeau jaune pale structure

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-SHELL-02 admin clair bandeau jaune pale structure

## Objectifs

Vérifier automatiquement le comportement : COMP-SHELL-02 admin clair bandeau jaune pale structure

## Description

### Exigence vérifiable

Le test **TEST-U288** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/shellCorrection.test.ts`](../../tests/components/shellCorrection.test.ts)
- Nom / identification : `COMP-SHELL-02 admin clair bandeau jaune pale structure`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Le bandeau de l’administration utilise `#fde68a` en thème clair et `#451a03` en thème sombre. Le menu utilise `--abs-sidebar-admin`.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/shellCorrection.test.ts` et contrôler le cas `COMP-SHELL-02 admin clair bandeau jaune pale structure

## Références

[`tests/components/shellCorrection.test.ts`](../../tests/components/shellCorrection.test.ts) · [Index des exigences](README.md)
