---
id: "UNIT-AGENT-06"
titre: "Exigence de test — références et appels convertibles des huit périphériques"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — références et appels convertibles des huit périphériques

## Contexte

L’agent propose des blocs dans la fenêtre flottante de l’éditeur.

## Objectifs

Vérifier la correspondance des fiches avec les connecteurs du catalogue, convertir un exemple par périphérique et détecter une broche ECHO incompatible dans une mesure imbriquée.

## Description

- Fichier de test : [`tests/unit/blockAgent.test.ts`](../../tests/unit/blockAgent.test.ts)
- Nom / identification : `UNIT-AGENT-06: références et appels convertibles des huit périphériques`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx vitest run tests/unit/blockAgent.test.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
