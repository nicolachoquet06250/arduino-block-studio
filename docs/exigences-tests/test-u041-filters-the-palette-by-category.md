---
id: "TEST-U041"
titre: "Exigence de test — filters the palette by category"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — filters the palette by category

## Contexte

Exigence associée au test de composants Vitest intitulé « filters the palette by category ».

## Objectifs

Vérifier que les vingt catégories des cinq familles restent accessibles et affichent chacune les blocs qui lui sont rattachés.

## Description

### Exigence vérifiable

Le test **TEST-U041** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `filters the palette by category`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Le test déplie les familles. Pour chaque catégorie, il vérifie que le bouton est visible et que son activation replie la liste. Il compare ensuite les identifiants `data-palette-key` aux définitions de la catégorie, en écartant `function_def` dont la création passe par les onglets de fonctions.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/components.test.ts` et contrôler le cas `filters the palette by category`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [Index des exigences](README.md)
