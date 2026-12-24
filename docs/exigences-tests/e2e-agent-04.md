---
id: "E2E-AGENT-04"
titre: "Exigence de test — robot déplaçable et conversation flottante ou plein écran"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — robot déplaçable et conversation flottante ou plein écran

## Contexte

L’agent propose des blocs dans la fenêtre flottante de l’éditeur.

## Objectifs

Vérifier le déplacement au doigt et à la souris, le plein écran mobile, le bouton de bascule sur ordinateur et la conservation du brouillon.

## Description

- Fichier de test : [`tests/e2e/blockAgent.spec.ts`](../../tests/e2e/blockAgent.spec.ts)
- Nom / identification : `E2E-AGENT-04: robot déplaçable et conversation flottante ou plein écran`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx playwright test tests/e2e/blockAgent.spec.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
