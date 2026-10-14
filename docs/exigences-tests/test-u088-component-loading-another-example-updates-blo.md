---
id: "TEST-U088"
titre: "Exigence de test — component: loading another example updates blocks and closes menu"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — component: loading another example updates blocks and closes menu

## Contexte

Le composant Vue et ses gestionnaires d'interaction doivent être couverts par un test isolé avec Vue Test Utils et jsdom.

## Objectifs

Vérifier **component: loading another example updates blocks and closes menu** et empêcher sa régression.

## Description

### Exigence vérifiable

Le scénario **TEST-U088** doit passer avec un store Pinia isolé ; il vérifie les interactions utilisateur et les états attendus.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: loading another example updates blocks and closes menu`
- Classification : composant Vue, Vitest/jsdom
- Préconditions : application montée dans un contexte Pinia neuf
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le test ne prétend pas remplacer une vérification visuelle navigateur. Les E2E Playwright couvrent les gestes réels.

## Validation

Exécuter `npm run test:components -- --testNamePattern "component: loading another example updates blocks and closes menu"` et `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Registre](README.md)
