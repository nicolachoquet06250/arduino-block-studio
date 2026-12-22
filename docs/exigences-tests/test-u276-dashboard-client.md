---
id: "TEST-U276"
titre: "Exigence de test - COMP-DASH-02 affiche barre basse mobile quatre sections et burger"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-DASH-02 affiche barre basse mobile quatre sections et burger

## Contexte

Ce scénario couvre le tableau de bord client décrit dans [SPEC-75](../specifications/75-dashboard-client.md).

Le test s’intitule « COMP-DASH-02 affiche barre basse mobile quatre sections et burger ».

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH-02 affiche barre basse mobile quatre sections et burger

## Description

### Exigence vérifiable

Le test **TEST-U276** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts)
- Nom / identification : `COMP-DASH-02 affiche barre basse mobile quatre sections et burger`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

- Vérifier que le bouton contrôle le menu nommé et que la touche Échap le ferme.
- Vérifier que la barre utilise les raccourcis de la session et que l’accès à la
  classe dépend des droits. Les mesures de la grille et les clics réels relèvent
  des scénarios Playwright.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardRedesign.test.ts` et contrôler le cas `COMP-DASH-02 affiche barre basse mobile quatre sections et burger`.

## Références

[`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts) · [Index des exigences](README.md)
