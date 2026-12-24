---
id: "UNIT-AGENT-05"
titre: "Exigence de test — contexte de câblage et correction des propositions répétées"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — contexte de câblage et correction des propositions répétées

## Contexte

L’agent propose des blocs dans la fenêtre flottante de l’éditeur.

## Objectifs

Vérifier deux montages sur D4 et D7, les connexions invalides, les réponses identiques et la disparition de blocs.

## Description

- Fichier de test : [`tests/unit/blockAgent.test.ts`](../../tests/unit/blockAgent.test.ts)
- Nom / identification : `UNIT-AGENT-05: contexte de câblage et correction des propositions répétées`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx vitest run tests/unit/blockAgent.test.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
