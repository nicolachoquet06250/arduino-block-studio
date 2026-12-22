---
id: "TEST-U290"
titre: Exigence de test - COMP-SHELL-04 tokens sidebar contenu light dark
type: "specification"
statut: "implémenté"
mise_a_jour: 2026-12-22
---

# Exigence de test — COMP-SHELL-04 tokens sidebar contenu light dark

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-SHELL-04 tokens sidebar contenu light dark

## Objectifs

Vérifier automatiquement le comportement : COMP-SHELL-04 tokens sidebar contenu light dark

## Description

### Exigence vérifiable

Le test **TEST-U290** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/shellCorrection.test.ts`](../../tests/components/shellCorrection.test.ts)
- Nom / identification : `COMP-SHELL-04 tokens sidebar contenu light dark`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les deux espaces partagent un fond clair `#f6f8fb` ou sombre `#0a0f1e`. La barre client utilise `#eef4f6` en thème clair et la barre admin `#fef3c7`. Les règles système ne modifient pas un thème explicite.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/shellCorrection.test.ts` et contrôler le cas `COMP-SHELL-04 tokens sidebar contenu light dark

## Références

[`tests/components/shellCorrection.test.ts`](../../tests/components/shellCorrection.test.ts) · [Index des exigences](README.md)
