---
id: "TEST-U303"
titre: Exigence de test - COMP-DOC2-01 deux cartes rayon 16
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-DOC2-01 deux cartes rayon 16

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-DOC2-01 deux cartes rayon 16

## Objectifs

Vérifier automatiquement le comportement : COMP-DOC2-01 deux cartes rayon 16

## Description

### Exigence vérifiable

Le test **TEST-U303** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/docsTwoCards.test.ts`](../../tests/components/docsTwoCards.test.ts)
- Nom / identification : `COMP-DOC2-01 deux cartes rayon 16`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les cartes du sommaire et du document ont un rayon de 16 px. Sur ordinateur le sommaire mesure au maximum 380 px. Les deux zones se superposent verticalement sur téléphone.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/docsTwoCards.test.ts` et contrôler le cas `COMP-DOC2-01 deux cartes rayon 16

## Références

[`tests/components/docsTwoCards.test.ts`](../../tests/components/docsTwoCards.test.ts) · [Index des exigences](README.md)
