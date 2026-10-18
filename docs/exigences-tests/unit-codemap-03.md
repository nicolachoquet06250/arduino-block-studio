---
id: "UNIT-CODEMAP-03"
titre: "Exigence de test — choisit le bloc imbriqué le plus précis et n’altère pas une fonction utilisateur"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — choisit le bloc imbriqué le plus précis et n’altère pas une fonction utilisateur

## Contexte

Le C++ généré doit rester identique au code compilé tout en reliant ses lignes aux blocs.

## Objectifs

Vérifier : choisit le bloc imbriqué le plus précis et n’altère pas une fonction utilisateur.

## Description

### Exigence vérifiable

**UNIT-CODEMAP-03** garantit une partie de la correspondance source (SPEC-62).

### Scénario de test

- Fichier de test : [`tests/unit/codeMap.test.ts`](../../tests/unit/codeMap.test.ts)
- Nom / identification : `choisit le bloc imbriqué le plus précis et n’altère pas une fonction utilisateur`
- Préconditions : blocks du programme et store Pinia.
- Résultat attendu : code valide et sélection cohérente.

## Contraintes et limites

L’instrumentation temporaire ne doit jamais arriver jusqu’au compilateur C++.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/62-correspondance-blocs-cpp.md) · [Test](../../tests/unit/codeMap.test.ts)
