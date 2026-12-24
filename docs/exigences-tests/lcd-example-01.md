---
id: "LCD-EXAMPLE-01"
titre: "Exigence — LCD-EXAMPLE-01: LCD Hello World example initializes once and matches generated C++ and preview"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — LCD-EXAMPLE-01: LCD Hello World example initializes once and matches generated C++ and preview

## Contexte

Ajout de l'exemple Hello World LCD dans le dropdown Exemples.

## Objectifs

Vérifier le chargement du programme, la génération C++ et l'affichage de « Hello World » dans le simulateur LCD.

## Description

- Nom / identification : `LCD-EXAMPLE-01: LCD Hello World example initializes once and matches generated C++ and preview`
- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)

## Contraintes et limites

Le simulateur LCD est pédagogique ; le contrôleur I²C réel doit être raccordé à l'adresse 0x27.

## Validation

Exécuter `npm run test:unit`.

## Références

- [Exemple LCD](../../shared/data/examples.ts)
- [Spécification fonctionnelle](../specifications/lcd-hello-world-example.md)
