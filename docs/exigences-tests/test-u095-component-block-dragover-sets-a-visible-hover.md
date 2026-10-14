---
id: "TEST-U095"
titre: "Exigence de test — component: block dragover sets a visible hover marker"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — component: block dragover sets a visible hover marker

## Contexte

Le composant Vue et ses gestionnaires d'interaction doivent être couverts par un test isolé avec Vue Test Utils et jsdom.

## Objectifs

Vérifier **component: block dragover sets a visible hover marker** et empêcher sa régression.

## Description

### Exigence vérifiable

Le scénario **TEST-U095** doit passer avec un store Pinia isolé ; il vérifie les interactions utilisateur et les états attendus.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: block dragover sets a visible hover marker`
- Classification : composant Vue, Vitest/jsdom
- Préconditions : application montée dans un contexte Pinia neuf
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le test ne prétend pas remplacer une vérification visuelle navigateur. Les E2E Playwright couvrent les gestes réels.

## Validation

Exécuter `npm run test:components -- --testNamePattern "component: block dragover sets a visible hover marker"` et `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Registre](README.md)
