---
id: "UNIT-AGENT-02"
titre: "Exigence de test — correction locale puis repli Gemini autorisé sans téléchargement"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — correction locale puis repli Gemini autorisé sans téléchargement

## Contexte

L’agent propose des blocs dans le panneau de droite de l’éditeur.

## Objectifs

Vérifier que la correction locale précède le recours autorisé au serveur et que le téléchargement de Chrome ne bloque pas la discussion.

## Description

- Fichier de test : [`tests/unit/blockAgent.test.ts`](../../tests/unit/blockAgent.test.ts)
- Nom / identification : `UNIT-AGENT-02: correction locale puis repli Gemini autorisé sans téléchargement`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx vitest run tests/unit/blockAgent.test.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
