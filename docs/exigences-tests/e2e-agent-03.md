---
id: "E2E-AGENT-03"
titre: "Exigence de test — dictée facultative, modification et fermeture du micro"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — dictée facultative, modification et fermeture du micro

## Contexte

L’agent propose des blocs dans la fenêtre flottante de l’éditeur.

## Objectifs

Vérifier le refus initial, la transcription en français, la correction avant envoi, l’arrêt à la fermeture du chat et la saisie manuelle après refus du micro.

## Description

- Fichier de test : [`tests/e2e/blockAgent.spec.ts`](../../tests/e2e/blockAgent.spec.ts)
- Nom / identification : `E2E-AGENT-03: dictée facultative, modification et fermeture du micro`

## Contraintes et limites

La reconnaissance vocale est simulée sans utiliser le micro.

## Validation

Exécuter `npx playwright test tests/e2e/blockAgent.spec.ts`.

## Références

[SPEC-92](../specifications/92-agent-blocs.md)
