---
id: "TEST-U308"
titre: Exigence de test - COMP-BLOC2-02 encoches marquees
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-BLOC2-02 encoches marquees

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-BLOC2-02 encoches marquees ».

## Objectifs

Vérifier automatiquement le comportement : COMP-BLOC2-02 encoches marquees

## Description

### Exigence vérifiable

Le test **TEST-U308** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/blocksTenons.test.ts`](../../tests/components/blocksTenons.test.ts)
- Nom / identification : `COMP-BLOC2-02 encoches marquees`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

L’encoche commence à 26 px. Les raccords des enfants reprennent le décalage du conteneur et les chapeaux ne comportent aucune encoche supérieure.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/blocksTenons.test.ts` et contrôler le cas `COMP-BLOC2-02 encoches marquees`.

## Références

[`tests/components/blocksTenons.test.ts`](../../tests/components/blocksTenons.test.ts) · [Index des exigences](README.md)
