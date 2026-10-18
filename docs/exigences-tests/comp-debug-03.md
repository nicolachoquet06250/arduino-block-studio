---
id: "COMP-DEBUG-03"
titre: "Exigence de test — ajout et retrait des points d’arrêt sur écran tactile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — bascule tactile d’un breakpoint

## Contexte

Dans l’en-tête du bloc, un appui sur le point d’arrêt ne doit pas être interprété comme un glisser-déposer sur tablette ou mobile.

## Objectifs

Permettre d’ajouter **et** retirer un breakpoint par deux appuis successifs sur le même bouton, comme sur desktop.

## Description

### Exigence vérifiable

**COMP-DEBUG-03** : les interactions tactiles sur le bouton de point d’arrêt ne déclenchent pas le déplacement du bloc et les appuis successifs alternent son état.

### Scénario de test

- Fichier de test : [`tests/components/debugger.test.ts`](../../tests/components/debugger.test.ts)
- Nom / identification : `bascule un breakpoint deux fois avec les événements tactiles sans propager le drag`
- Préconditions : carte de bloc présente, breakpoint initialement absent.
- Résultat attendu : premier appui = breakpoint actif, deuxième appui = breakpoint inactif, bloc inchangé.

## Contraintes et limites

Le test Playwright utilise le vrai mécanisme de toucher de Chromium sur les profils tablette et mobile, mais ne remplace pas un essai sur tous les appareils physiques.

## Validation

`npm run test:requirements:check` et suites Vitest/Playwright via GitHub Actions.

## Références

[Spécification Débogage](../specifications/61-debogage-pas-a-pas.md) · [Test](../../tests/components/debugger.test.ts)
