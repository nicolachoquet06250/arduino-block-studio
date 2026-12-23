---
id: "UNIT-AGENT-01"
titre: "Exigence de test — validation et insertion sans modifier le programme initial"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — validation et insertion sans modifier le programme initial

## Contexte

L’agent propose des blocs dans le panneau de droite de l’éditeur.

## Objectifs

Refuser les données incomplètes et contrôler les liens de parenté après fusion avec Blink.

## Description

- Fichier de test : [`tests/unit/blockAgent.test.ts`](../../tests/unit/blockAgent.test.ts)
- Nom / identification : `UNIT-AGENT-01: validation et insertion sans modifier le programme initial`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx vitest run tests/unit/blockAgent.test.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
