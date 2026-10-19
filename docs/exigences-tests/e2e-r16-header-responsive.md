---
id: "E2E-R16"
titre: "Exigence de test — navigation responsive du header R16"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — navigation responsive R16

## Contexte

Redesign de la navigation compacte d'ArduinoBlock Studio.

## Objectifs

Valider : boutons Annuler / Rétablir / Historique intercalés entre Blocs et Simulateur avec fonctionnement du store.

## Description

### Exigence vérifiable

boutons Annuler / Rétablir / Historique intercalés entre Blocs et Simulateur avec fonctionnement du store.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `mobile history actions sit between Blocs and Simulateur and control the undo timeline`
- Classification : E2E Playwright
- Préconditions : navigateur Chromium mobile et tablette
- Résultat attendu : commandes et navigation accessibles avec l'éditeur inchangé.

## Contraintes et limites

Aucune émulation ne remplace un contrôle tactile sur appareil physique.

## Validation

`npm run test:e2e -- --grep "E2E-R16"`.

## Références

[Spécification du header](../specifications/65-navigation-header-responsive.md) · [Suite E2E](../../tests/e2e/responsive.spec.ts)
