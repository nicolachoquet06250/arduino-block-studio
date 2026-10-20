---
id: "VR-CHAIR-06"
titre: "Exigence de test VR — désactive la locomotion normale assis puis la rétablit debout"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — désactive la locomotion normale assis puis la rétablit debout

## Contexte

L'atelier WebXR Meta IWSDK charge un environnement 3D Blender et permet à l'utilisateur de s'asseoir sur une chaise ergonomique à roulettes et de la déplacer aux manettes.

## Objectifs

La locomotion IWSDK (slide, turn, jump) est suspendue assis et restaurée à la sortie.

## Description

### Exigence vérifiable

**VR-CHAIR-06** contrôle le fonctionnement de la chaise en mode assis et l'intégration du modèle de scène.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `désactive la locomotion normale assis puis la rétablit debout`
- Préconditions : les modules `vr/src/workshop/chairMotion.ts` et `chairSession.ts` sont disponibles.
- Résultat attendu : La locomotion IWSDK (slide, turn, jump) est suspendue assis et restaurée à la sortie.

## Contraintes et limites

La vérification automatisée contrôle la logique et son intégration ; une séance en casque Meta Quest reste nécessaire pour évaluer le confort de l'assise et la conformité des poses réelles. L'asset FBX doit être présent sous `vr/public/models/Atelier_Electronique.fbx` pour afficher la pièce.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build`.

## Références

[Code des mouvements](../../vr/src/workshop/chairMotion.ts) · [Implémentation IWSDK](../../vr/src/workshop/chairSession.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)
