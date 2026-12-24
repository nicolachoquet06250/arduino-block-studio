---
id: "UNIT-AGENT-04"
titre: "Exigence de test — annulation pendant la création sans fuite vers Gemini"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — annulation pendant la création sans fuite vers Gemini

## Contexte

L’agent propose des blocs dans le panneau de droite de l’éditeur.

## Objectifs

Libérer une session créée tardivement sans transmettre la demande annulée au serveur.

## Description

- Fichier de test : [`tests/unit/blockAgent.test.ts`](../../tests/unit/blockAgent.test.ts)
- Nom / identification : `UNIT-AGENT-04: annulation pendant la création sans fuite vers Gemini`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx vitest run tests/unit/blockAgent.test.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
