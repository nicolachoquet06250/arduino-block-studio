---
id: "VR-CHAIR-07"
titre: "Exigence de test VR — charge le FBX depuis le workshop et isole la chaise indépendante"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — charge le FBX depuis le workshop et isole la chaise indépendante

## Contexte

L'atelier WebXR Meta IWSDK charge un environnement 3D Blender et permet à l'utilisateur de s'asseoir sur une chaise ergonomique à roulettes et de la déplacer aux manettes.

## Objectifs

La scène chargée utilise le FBX original, détache la chaise et la rend sélectionnable au rayon et au toucher (hand tracking).

## Description

### Exigence vérifiable

**VR-CHAIR-07** contrôle le fonctionnement de la chaise en mode assis et l'intégration du modèle de scène.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `charge le FBX depuis le workshop et isole la chaise indépendante`
- Préconditions : les modules `vr/src/workshop/chairMotion.ts` et `chairSession.ts` sont disponibles.
- Résultat attendu : La scène chargée utilise le FBX original, détache la chaise et la rend sélectionnable au rayon et au toucher (hand tracking).

## Contraintes et limites

La vérification automatisée contrôle la logique et son intégration ; une séance en casque Meta Quest reste nécessaire pour évaluer le confort de l'assise et la conformité des poses réelles. L'asset FBX doit être présent sous `vr/public/models/Atelier_Electronique.fbx` pour afficher la pièce.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build`.

## Références

[Code des mouvements](../../vr/src/workshop/chairMotion.ts) · [Implémentation IWSDK](../../vr/src/workshop/chairSession.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)
