---
id: "UNIT-VR-SEATED-02"
titre: "Exigence de test — conserve le joystick analogique et son arrêt instantané quand le joueur est assis sur mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — conserve le joystick analogique et son arrêt instantané quand le joueur est assis sur mobile

## Contexte

Le mode navigateur de l’atelier VR doit permettre de déplacer le fauteuil assis, au lieu de couper les contrôles FPS et tactiles.

## Objectifs

Vérifier : conserve le joystick analogique et son arrêt instantané quand le joueur est assis sur mobile.

## Description

### Exigence vérifiable

**UNIT-VR-SEATED-02** : Le joystick tactile conserve le déplacement analogique assis et debout, arrête au relâchement et ne laisse pas la chaise en mouvement après s’être relevé.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `conserve le joystick analogique et son arrêt instantané quand le joueur est assis sur mobile`
- Préconditions : contrôleur de navigation navigateur, modèle de déplacement de la chaise et position initiale de l’atelier.
- Résultat attendu : Le joystick tactile conserve le déplacement analogique assis et debout, arrête au relâchement et ne laisse pas la chaise en mouvement après s’être relevé.

## Contraintes et limites

Le test unitaire utilise des frames et événements déterministes ; la validation des objets 3D réels en navigateur nécessite les E2E ainsi qu’un essai sur appareil physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, GitHub Actions.

## Références

[Navigation](../../vr/src/browserNavigation.ts) · [Assise](../../vr/src/workshop/chairSession.ts) · [Mouvement](../../vr/src/workshop/chairMotion.ts) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
