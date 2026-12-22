---
id: "COMP-LIBS-01"
titre: "Exigence de test — ouvre le catalogue, sélectionne Wire et montre la dépendance dans le projet"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — ouvre le catalogue, sélectionne Wire et montre la dépendance dans le projet

## Contexte

Le catalogue des bibliothèques AVR est intégré à chaque projet ArduinoBlock Studio.

## Objectifs

Vérifier : ouvre le catalogue, sélectionne Wire et montre la dépendance dans le projet.

## Description

### Exigence vérifiable

Le filtre `i2c` ou `ecrans` retrouve Wire avec sa sélection active. La saisie `Servo.h` limite les résultats à la bibliothèque correspondante. Le bouton de fermeture et l’événement natif d’annulation ferment chacun le dialogue.

### Scénario de test

- Fichier de test : [`tests/components/arduinoLibraries.test.ts`](../../tests/components/arduinoLibraries.test.ts)
- Nom / identification : `ouvre le catalogue, sélectionne Wire et montre la dépendance dans le projet`
- Préconditions : bibliothèque de projets et store Pinia initialisés.
- Résultat attendu : la sélection et le C++ restent cohérents.

## Contraintes et limites

Aucune bibliothèque tierce arbitraire n'est installée dans le compilateur WebAssembly.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/63-gestionnaire-bibliotheques.md) · [Test](../../tests/components/arduinoLibraries.test.ts)
