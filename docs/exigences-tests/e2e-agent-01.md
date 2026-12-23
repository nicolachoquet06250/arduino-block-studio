---
id: "E2E-AGENT-01"
titre: "Exigence de test — dialogue local, aperçu, ajout et annulation"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — dialogue local, aperçu, ajout et annulation

## Contexte

L’agent propose des blocs dans le panneau de droite de l’éditeur.

## Objectifs

Vérifier que la démo ne charge ni l’onglet ni la conversation, puis se connecter. Faire passer la LED de D9 à D8 par dialogue. Vérifier l’aperçu puis ajouter les blocs et restaurer le programme par Ctrl + Z.

## Description

- Fichier de test : [`tests/e2e/blockAgent.spec.ts`](../../tests/e2e/blockAgent.spec.ts)
- Nom / identification : `E2E-AGENT-01: dialogue local, aperçu, ajout et annulation`

## Contraintes et limites

Les interactions avec les modèles sont simulées, sans clé externe ni carte physique.

## Validation

Exécuter `npx playwright test tests/e2e/blockAgent.spec.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
