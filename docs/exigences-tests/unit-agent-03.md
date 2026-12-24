---
id: "UNIT-AGENT-03"
titre: "Exigence de test — session Gemini structurée et sans stockage"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — session Gemini structurée et sans stockage

## Contexte

L’agent propose des blocs dans la fenêtre flottante de l’éditeur.

## Objectifs

Contrôler le schéma de sortie, le programme, le brouillon, les connexions d’une LED et d’un capteur ultrasonique et la désactivation du stockage des interactions.

## Description

- Fichier de test : [`tests/unit/blockAgent.test.ts`](../../tests/unit/blockAgent.test.ts)
- Nom / identification : `UNIT-AGENT-03: session Gemini structurée et sans stockage`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx vitest run tests/unit/blockAgent.test.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
