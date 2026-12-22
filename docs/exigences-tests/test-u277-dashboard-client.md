---
id: "TEST-U277"
titre: "Exigence de test - COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente

## Contexte

Ce scénario couvre le tableau de bord client décrit dans [SPEC-75](../specifications/75-dashboard-client.md).

Le test s’intitule « COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente ».

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente

## Description

### Exigence vérifiable

Le test **TEST-U277** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts)
- Nom / identification : `COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

- Vérifier la présence des mentions du plan gratuit et de la formule actuelle.
- Vérifier la section sans carte parente et la variante avec résumé de commande.
- Contrôler que l’URL suit le plan et la période, que le choix coché correspond
  au plan affiché et que le paiement dépend des CGV et de la configuration du serveur.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardRedesign.test.ts` et contrôler le cas `COMP-DASH-03 met en avant gratuit et plan actuel sans carte parente`.

## Références

[`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts) · [Index des exigences](README.md)
