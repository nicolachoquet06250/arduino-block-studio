---
id: "VR-TOOLBAR-COPY-01"
titre: "Exigence de test VR — retirer la copie C++ de la barre des blocs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — retirer la copie C++ de la barre des blocs

## Contexte

Lorsque l’éditeur de blocs est visible sur le moniteur incurvé de l’atelier VR / 3D, une barre flottante séparée du moniteur présente les actions de simulation et de débogage.

## Objectifs

Éviter d’encombrer la barre de commandes par un bouton de copie C++ superflu, sans retirer les commandes de simulation et de débogage ni modifier l’interface 2D.

## Description

### Exigence vérifiable

**VR-TOOLBAR-COPY-01** : Quand `monitorEditor.visible` est vrai, la barre de commandes flottante conserve « Pas à pas » et « Debug », mais ne propose plus « Copier C++ ».

### Scénario de test

- Fichier de test : [`tests/unit/vrWorkshopStartup.test.ts`](../../tests/unit/vrWorkshopStartup.test.ts)
- Nom / identification : `n’affiche pas Copier C++ dans la barre de commandes des blocs VR`
- Préconditions : source de la scène VR disponible.
- Résultat attendu : la branche d’affichage du moniteur visible conserve les commandes attendues et ne déclare aucun bouton « Copier C++ ».

## Contraintes et limites

Le test vérifie statiquement la déclaration des commandes. Le rendu interactif sur casque VR reste couvert par les validations d’intégration et les vérifications sur appareil.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:build` et GitHub Actions.

## Références

[Commandes de l’atelier VR](../../vr/src/main.ts) · [Test unitaire](../../tests/unit/vrWorkshopStartup.test.ts)
