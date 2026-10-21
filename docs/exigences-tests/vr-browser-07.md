---
id: "VR-BROWSER-07"
titre: "Exigence de test VR — bascule assis debout depuis le bouton navigateur sans recharger la scène WebGL"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test VR — bascule assis debout depuis le bouton navigateur sans recharger la scène WebGL

## Contexte

Le rendu FBX WebGL complet est coûteux dans Chromium logiciel sur les runners GitHub Actions, ce qui rend instables les assertions Playwright de clics répétés. Le bouton de chaise doit néanmoins rester fonctionnel sur PC, tablette et mobile.

## Objectifs

Garantir les transitions assis/debout par activation du véritable gestionnaire DOM, tout en conservant un test E2E de chargement complet sur les trois plateformes.

## Description

### Exigence vérifiable

**VR-BROWSER-07** : la commande navigateur est masquée hors atelier, n'agit pas si elle est inactive, alterne correctement assis et debout, actualise immédiatement son texte et son état ARIA, demande le rafraîchissement de scène et libère son gestionnaire après destruction.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `bascule assis debout depuis le bouton navigateur sans recharger la scène WebGL`
- Préconditions : bouton DOM et session de chaise simulée ; moteur WebGL non requis.
- Résultat attendu : les clics alternent assis/debout, textes et attributs ARIA sont cohérents, l'état masqué empêche l'action et le désabonnement fonctionne.

## Contraintes et limites

Le test DOM ne simule pas la physique IWSDK ; les contrôles réels des chargements FBX, caméra et interfaces PC/tablette/mobile restent assurés par le smoke test E2E. Les détails de locomotion et de collision possèdent leurs tests unitaires propres.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Bouton navigateur](../../vr/src/workshop/browserChairToggle.ts) · [Atelier](../../vr/src/main.ts) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
