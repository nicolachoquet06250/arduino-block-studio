---
id: "E2E-L12"
titre: "Exigence — selecting Hello World LCD loads the sketch and displays its message in simulation"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — selecting Hello World LCD loads the sketch and displays its message in simulation

## Contexte

Ajout de l'exemple Hello World LCD dans le dropdown Exemples.

## Objectifs

Vérifier le chargement du programme, la génération C++ et l'affichage de « Hello World » dans le simulateur LCD.

## Description

- Nom / identification : `selecting Hello World LCD loads the sketch and displays its message in simulation`
- Fichier de test : [`tests/e2e/lcdHelloWorldExample.spec.ts`](../../tests/e2e/lcdHelloWorldExample.spec.ts)

## Contraintes et limites

Le simulateur LCD est pédagogique ; le contrôleur I²C réel doit être raccordé à l'adresse 0x27.

## Validation

Exécuter `npm run test:e2e`.

## Références

- [Exemple LCD](../../shared/data/examples.ts)
- [Spécification fonctionnelle](../specifications/lcd-hello-world-example.md)
