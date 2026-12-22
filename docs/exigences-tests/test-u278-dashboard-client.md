---
id: "TEST-U278"
titre: "Exigence de test - COMP-DASH-04 garde recherche reglage et icone format PDF"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-DASH-04 garde recherche reglage et icone format PDF

## Contexte

Ce scénario couvre le tableau de bord client décrit dans [SPEC-75](../specifications/75-dashboard-client.md).

Le test s’intitule « COMP-DASH-04 garde recherche reglage et icone format PDF ».

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH-04 garde recherche reglage et icone format PDF

## Description

### Exigence vérifiable

Le test **TEST-U278** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts)
- Nom / identification : `COMP-DASH-04 garde recherche reglage et icone format PDF`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

- Vérifier le lien vers les PDF des factures et le libellé de mesure indisponible
  dans la préférence de recherche locale.
- Monter la recherche en limitant les destinations à la sécurité. Saisir
  « authentification », vérifier qu’un unique bouton est proposé et que le clic
  émet la destination `security`.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardRedesign.test.ts` et contrôler le cas `COMP-DASH-04 garde recherche reglage et icone format PDF`.

## Références

[`tests/components/dashboardRedesign.test.ts`](../../tests/components/dashboardRedesign.test.ts) · [Index des exigences](README.md)
