---
id: "VR-STARTUP-02"
titre: "Exigence de test VR — laisse la pièce visible sans grands panneaux jusqu’à ouverture des blocs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — laisse la pièce visible sans grands panneaux jusqu’à ouverture des blocs

## Contexte

La scène de l'atelier Arduino contenait le nouveau modèle FBX, mais l'application lançait toujours l'ancien accueil et superposait les panneaux flottants. Le serveur local IWSDK ouvrait également un éditeur de scènes qui pouvait échouer lors de ses requêtes réseau.

## Objectifs

L'atelier affiche la pièce complète et uniquement des contrôles compacts, et les anciens panneaux restent accessibles uniquement sur demande.

## Description

### Exigence vérifiable

**VR-STARTUP-02** garantit que la scène 3D est la vue VR principale dès le lancement, avec un accès volontaire aux outils de développement et aux panneaux de l'ancienne interface.

### Scénario de test

- Fichier de test : [`tests/unit/vrWorkshopStartup.test.ts`](../../tests/unit/vrWorkshopStartup.test.ts)
- Nom / identification : `laisse la pièce visible sans grands panneaux jusqu’à ouverture des blocs`
- Préconditions : le modèle FBX et la configuration Meta IWSDK sont présents.
- Résultat attendu : L'atelier affiche la pièce complète et uniquement des contrôles compacts, et les anciens panneaux restent accessibles uniquement sur demande.

## Contraintes et limites

Les tests contrôlent le code et le manifeste sans reproduire les requêtes du serveur IWSDK local ni les interactions Meta Quest. Un test dans le navigateur et sur casque est nécessaire pour confirmer le rendu et le confort.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Code VR](../../vr/src/main.ts) · [Configuration Vite](../../vr/vite.config.ts) · [Tests](../../tests/unit/vrWorkshopStartup.test.ts) · [Guide VR](../../vr/README.md)
