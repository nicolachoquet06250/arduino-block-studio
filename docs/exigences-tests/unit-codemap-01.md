---
id: "UNIT-CODEMAP-01"
titre: "Exigence de test — préserve strictement le code C++ de la compilation et supprime les annotations techniques"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — préserve strictement le code C++ de la compilation et supprime les annotations techniques

## Contexte

Le C++ généré doit rester identique au code compilé tout en reliant ses lignes aux blocs.

## Objectifs

Vérifier : préserve strictement le code C++ de la compilation et supprime les annotations techniques.

## Description

### Exigence vérifiable

**UNIT-CODEMAP-01** garantit une partie de la correspondance source (SPEC-62).

### Scénario de test

- Fichier de test : [`tests/unit/codeMap.test.ts`](../../tests/unit/codeMap.test.ts)
- Nom / identification : `préserve strictement le code C++ de la compilation et supprime les annotations techniques`
- Préconditions : blocks du programme et store Pinia.
- Résultat attendu : code valide et sélection cohérente.

## Contraintes et limites

L’instrumentation temporaire ne doit jamais arriver jusqu’au compilateur C++.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/62-correspondance-blocs-cpp.md) · [Test](../../tests/unit/codeMap.test.ts)
