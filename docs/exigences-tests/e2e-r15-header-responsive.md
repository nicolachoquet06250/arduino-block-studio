---
id: "E2E-R15"
titre: "Exigence de test — navigation responsive du header R15"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — navigation responsive R15

## Contexte

Redesign de la navigation compacte d'ArduinoBlock Studio.

## Objectifs

Valider : burger placé après corbeille, seules les entrées à sous-menu comportent un chevron, aucune action principale n'est masquée.

## Description

### Exigence vérifiable

burger placé après corbeille, seules les entrées à sous-menu comportent un chevron, aucune action principale n'est masquée.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `mobile header places the burger after Effacer and reserves chevrons for submenus`
- Classification : E2E Playwright
- Préconditions : navigateur Chromium mobile et tablette
- Résultat attendu : commandes et navigation accessibles avec l'éditeur inchangé.

## Contraintes et limites

Aucune émulation ne remplace un contrôle tactile sur appareil physique.

## Validation

`npm run test:e2e -- --grep "E2E-R15"`.

## Références

[Spécification du header](../specifications/65-navigation-header-responsive.md) · [Suite E2E](../../tests/e2e/responsive.spec.ts)
