---
id: "E2E-AGENT-02"
titre: "Exigence de test — modèle en téléchargement, relais Gemini explicite et remplacement"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — modèle en téléchargement, relais Gemini explicite et remplacement

## Contexte

L’agent propose des blocs dans le panneau de droite de l’éditeur.

## Objectifs

Refuser un appel anonyme et attendre l’accord du compte connecté avant la requête Gemini. Vérifier le remplacement.

## Description

- Fichier de test : [`tests/e2e/blockAgent.spec.ts`](../../tests/e2e/blockAgent.spec.ts)
- Nom / identification : `E2E-AGENT-02: modèle en téléchargement, relais Gemini explicite et remplacement`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx playwright test tests/e2e/blockAgent.spec.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
