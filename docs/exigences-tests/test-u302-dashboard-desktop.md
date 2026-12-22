---
id: "TEST-U302"
titre: Exigence de test - COMP-DASH2-04 titre droite sidebar client
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-DASH2-04 titre droite sidebar client

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-DASH2-04 titre droite sidebar client

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH2-04 titre droite sidebar client

## Description

### Exigence vérifiable

Le test **TEST-U302** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardDesktop.test.ts`](../../tests/components/dashboardDesktop.test.ts)
- Nom / identification : `COMP-DASH2-04 titre droite sidebar client`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Le titre de l’espace apparaît près de la marque. Le contenu client occupe toute la largeur disponible, sans décalage supplémentaire de 240 px.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardDesktop.test.ts` et contrôler le cas `COMP-DASH2-04 titre droite sidebar client

## Références

[`tests/components/dashboardDesktop.test.ts`](../../tests/components/dashboardDesktop.test.ts) · [Index des exigences](README.md)
