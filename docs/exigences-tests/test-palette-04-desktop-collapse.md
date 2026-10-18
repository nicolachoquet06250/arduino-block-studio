---
id: "TEST-PALETTE-04"
titre: "Exigence de test — desktop palette collapse"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — desktop palette collapse

## Contexte

La palette peut être masquée sur desktop sans supprimer ses blocs et sans interférer avec le tiroir mobile.

## Objectifs

Vérifier le bouton accessible de repli, la préservation de l'espace de travail et l'indépendance du panneau mobile.

## Description

### Exigence vérifiable

Le contrôle de palette desktop doit démarrer fermé, s'ouvrir sur demande, conserver les 74 cartes disponibles, puis se replier sans altérer le tiroir mobile.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `collapses and restores the desktop palette without destroying its blocks or changing mobile drawers`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application montée avec un store Pinia isolé
- Résultat attendu : alternance des attributs d'accessibilité, blocs inchangés, tiroir mobile indépendant.

## Contraintes et limites

Les tests jsdom ne mesurent pas la géométrie CSS réelle ; la transition est validée par le scénario E2E-D32.

## Validation

Exécuter `npm run test:components`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [SPEC-02](../specifications/02-palette-categories.md)
