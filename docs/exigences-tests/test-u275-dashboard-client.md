---
id: "TEST-U275"
titre: "Exigence de test - COMP-DASH-01 couvre les dix vues du dashboard client"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-DASH-01 couvre les dix vues du dashboard client

## Contexte

Ce scénario couvre le tableau de bord client décrit dans [SPEC-75](../specifications/75-dashboard-client.md).

Le test s’intitule « COMP-DASH-01 couvre les dix vues du dashboard client ».

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH-01 couvre les dix vues du dashboard client

## Description

### Exigence vérifiable

Le test **TEST-U275** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts)
- Nom / identification : `COMP-DASH-01 couvre les dix vues du dashboard client`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

- Vérifier les dix clés d’onglet et leurs chemins canoniques.
- Vérifier que le tableau de bord rend le pied de page du site.
- Monter l’aperçu avec un projet vide, puis lui transmettre un projet cloud contenant
  des enfants et une clé inconnue. Vérifier les cinq premiers blocs reconnus dans
  l’ordre de lecture et le lien vers l’identifiant serveur.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardRedesign.test.ts` et contrôler le cas `COMP-DASH-01 couvre les dix vues du dashboard client`.

## Références

[`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts) · [Index des exigences](README.md)
