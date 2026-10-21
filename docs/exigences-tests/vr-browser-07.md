---
id: "VR-BROWSER-07"
titre: "Exigence de test VR — permet de s’asseoir au clavier et de piloter la chaise sur PC et mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test VR — assise et locomotion sur PC et mobile

## Contexte

La navigation navigateur ne reçoit pas les événements XR des manettes ; le contrôleur de chaise doit pouvoir être utilisé avec le clavier et le joystick tactile, sans modifier le comportement sur casque.

## Objectifs

Vérifier que la touche E active et désactive l'assise, qu'une touche maintenue ne répète pas le basculement, et que les axes de déplacement sont routés au contrôleur de chaise tant que l'utilisateur est assis.

## Description

### Exigence vérifiable

**VR-BROWSER-07** : Sur PC ou mobile, E active et désactive l'assise dans l'atelier ; les axes de marche commandent le mouvement de la chaise pendant l'assise et la marche normale est rétablie en se levant.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `permet de s’asseoir au clavier et de piloter la chaise sur PC et mobile`
- Préconditions : navigateur tactile simulé, contrôleur de navigation BrowserNavigation et horloge de frames contrôlée.
- Résultat attendu : la commande E bascule une seule fois par pression ; le déplacement est dirigé vers la chaise assise ; en se levant, il déplace de nouveau le joueur.

## Contraintes et limites

Le modèle 3D complet est validé séparément par les tests Playwright E2E desktop/tablette/mobile. La tenue de la pose en XR reste gérée par le contrôleur casque préexistant.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Session chaise](../../vr/src/workshop/chairSession.ts) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
