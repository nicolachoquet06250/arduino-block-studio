---
id: "E2E-AGENT-05"
titre: "Exigence de test — programme actif, câblage et brouillon séparés sur plusieurs tours"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — programme actif, câblage et brouillon séparés sur plusieurs tours

## Contexte

L’agent propose des blocs dans la fenêtre flottante de l’éditeur.

## Objectifs

Vérifier que le partage persiste, que le programme reflète les modifications et que décocher le partage retire le code et son brouillon.

## Description

- Fichier de test : [`tests/e2e/blockAgent.spec.ts`](../../tests/e2e/blockAgent.spec.ts)
- Nom / identification : `E2E-AGENT-05: programme actif, câblage et brouillon séparés sur plusieurs tours`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx playwright test tests/e2e/blockAgent.spec.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
