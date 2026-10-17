---
id: "COMPILER-RETRY-S01"
titre: "Exigence — compiler store: retries a transient fetch failure and resets logs after success"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — compiler store: retries a transient fetch failure and resets logs after success

## Contexte

La compilation AVR peut échouer sur une ressource réseau temporairement indisponible.

## Objectifs

Vérifier l'affichage conditionnel du bouton « Réessayer » et la sûreté de la nouvelle tentative.

## Description

- Nom / identification : `compiler store: retries a transient fetch failure and resets logs after success`
- Fichier de test : [`tests/unit/compilerStore.test.ts`](../../tests/unit/compilerStore.test.ts)

## Contraintes et limites

Une erreur permanente (HTTP 404 ou C++) ne doit pas activer la relance réseau. La compilation en cours ne doit jamais être exécutée deux fois.

## Validation

Exécuter `npm run test:unit` et le contrôle de traçabilité des exigences.

## Références

- [Spécification](../specifications/compiler-retry-button.md)
- [Gestion des erreurs](../../src/services/compilerDiagnostics.ts)
