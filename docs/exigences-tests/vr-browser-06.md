---
id: "VR-BROWSER-06"
titre: "Exigence de test VR — déplace le rig réel en diagonale et arrête immédiatement le joystick au relâchement hors contrôle"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test VR — déplacement analogique, propriété du pointeur et arrêt immédiat

## Contexte

Sur les appareils tactiles, la marche contrôlée par joystick doit s'arrêter lorsque le doigt est relevé même hors du contrôle, sans être interrompue par un second doigt.

## Objectifs

Tester les événements du contrôleur réellement monté, le déplacement effectif du rig joueur et la remise à zéro du joystick, sans dépendre du rendu WebGL logiciel des runners CI.

## Description

### Exigence vérifiable

**VR-BROWSER-06** : Une inclinaison diagonale du joystick déplace effectivement la position du joueur sur les deux axes ; un autre pointeur ne peut pas libérer la commande ; le relâchement ou l'annulation du pointeur actif, même hors du joystick, recentre la commande et interrompt le déplacement.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `déplace le rig réel en diagonale et arrête immédiatement le joystick au relâchement hors contrôle`
- Préconditions : contrôleur BrowserNavigation associé à un rig IWSDK simulé, contrôles tactiles et horloge de frame contrôlable.
- Résultat attendu : mouvement positif selon X et négatif selon Z pendant le drag, aucun déplacement après relâchement du doigt actif, variables CSS du joystick ramenées à zéro ; les événements d'un autre pointeur sont ignorés.

## Contraintes et limites

Le test s'exécute dans jsdom avec une horloge déterministe et vérifie la logique du contrôleur ; le chargement de la scène WebGL est vérifié séparément dans le test E2E PC/tablette/mobile.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run test:e2e` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Test unitaire](../../tests/unit/vrBrowserNavigation.test.ts) · [Test de scène E2E](../../tests/e2e/vr-browser-navigation.spec.ts)
