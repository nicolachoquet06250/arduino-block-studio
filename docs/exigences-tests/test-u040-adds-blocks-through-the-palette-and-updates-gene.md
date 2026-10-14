---
id: "TEST-U040"
titre: "Exigence de test — adds blocks through the palette and updates generated code"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — adds blocks through the palette and updates generated code

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « adds blocks through the palette and updates generated code ».

## Objectifs

Vérifier automatiquement le comportement : adds blocks through the palette and updates generated code.

## Description

### Exigence vérifiable

Le test **TEST-U040** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components.test.ts`](../../tests/components.test.ts)
- Nom / identification : `adds blocks through the palette and updates generated code`
- Classification : unitaire / intégration Vitest
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm test -- tests/components.test.ts` et contrôler le cas `adds blocks through the palette and updates generated code`.

## Références

[`tests/components.test.ts`](../../tests/components.test.ts) · [Index des exigences](README.md)
