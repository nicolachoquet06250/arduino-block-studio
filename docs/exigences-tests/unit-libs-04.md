---
id: "UNIT-LIBS-04"
titre: "Exigence de test — charge les anciens projets sans bibliothèques et rejette un import malformé"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — charge les anciens projets sans bibliothèques et rejette un import malformé

## Contexte

Le catalogue des bibliothèques AVR est intégré à chaque projet ArduinoBlock Studio.

## Objectifs

Vérifier : charge les anciens projets sans bibliothèques et rejette un import malformé.

## Description

### Exigence vérifiable

**UNIT-LIBS-04** valide un comportement de SPEC-63.

### Scénario de test

- Fichier de test : [`tests/unit/arduinoLibraries.test.ts`](../../tests/unit/arduinoLibraries.test.ts)
- Nom / identification : `charge les anciens projets sans bibliothèques et rejette un import malformé`
- Préconditions : bibliothèque de projets et store Pinia initialisés.
- Résultat attendu : la sélection et le C++ restent cohérents.

## Contraintes et limites

Aucune bibliothèque tierce arbitraire n'est installée dans le compilateur WebAssembly.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/63-gestionnaire-bibliotheques.md) · [Test](../../tests/unit/arduinoLibraries.test.ts)
