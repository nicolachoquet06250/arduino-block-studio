---
id: "COMPILER-RETRY-D03"
titre: "Exigence — retry classifier: ignores Worker stack-only network wording and invalid errors"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — retry classifier: ignores Worker stack-only network wording and invalid errors

## Contexte

La compilation AVR peut échouer sur une ressource réseau temporairement indisponible.

## Objectifs

Vérifier l'affichage conditionnel du bouton « Réessayer » et la sûreté de la nouvelle tentative.

## Description

- Nom / identification : `retry classifier: ignores Worker stack-only network wording and invalid errors`
- Fichier de test : [`tests/unit/compilerDiagnostics.test.ts`](../../tests/unit/compilerDiagnostics.test.ts)

## Contraintes et limites

Une erreur permanente (HTTP 404 ou C++) ne doit pas activer la relance réseau. La compilation en cours ne doit jamais être exécutée deux fois.

## Validation

Exécuter `npm run test:unit` et le contrôle de traçabilité des exigences.

## Références

- [Spécification](../specifications/compiler-retry-button.md)
- [Gestion des erreurs](../../src/services/compilerDiagnostics.ts)
