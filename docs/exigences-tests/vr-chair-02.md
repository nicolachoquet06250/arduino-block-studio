---
id: "VR-CHAIR-02"
titre: "Exigence de test VR — déplace la chaise et le joueur sur le joystick droit"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — déplace la chaise et le joueur sur le joystick droit

## Contexte

L'atelier WebXR Meta IWSDK charge un environnement 3D Blender et permet à l'utilisateur de s'asseoir sur une chaise ergonomique à roulettes et de la déplacer aux manettes.

## Objectifs

Le joystick droit déplace simultanément la chaise et l'origine XR selon la direction du regard, avec vitesse bornée.

## Description

### Exigence vérifiable

**VR-CHAIR-02** contrôle le fonctionnement de la chaise en mode assis et l'intégration du modèle de scène.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `déplace la chaise et le joueur sur le joystick droit`
- Préconditions : les modules `vr/src/workshop/chairMotion.ts` et `chairSession.ts` sont disponibles.
- Résultat attendu : Le joystick droit déplace simultanément la chaise et l'origine XR selon la direction du regard, avec vitesse bornée.

## Contraintes et limites

La vérification automatisée contrôle la logique et son intégration ; une séance en casque Meta Quest reste nécessaire pour évaluer le confort de l'assise et la conformité des poses réelles. L'asset FBX doit être présent sous `vr/public/models/Atelier_Electronique.fbx` pour afficher la pièce.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build`.

## Références

[Code des mouvements](../../vr/src/workshop/chairMotion.ts) · [Implémentation IWSDK](../../vr/src/workshop/chairSession.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)
