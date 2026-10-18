---
id: "COMP-CODEMAP-01"
titre: "Exigence de test — permet de cliquer sur une ligne C++ pour sélectionner le bloc source"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — permet de cliquer sur une ligne C++ pour sélectionner le bloc source

## Contexte

Le C++ généré doit rester identique au code compilé tout en reliant ses lignes aux blocs.

## Objectifs

Vérifier : permet de cliquer sur une ligne C++ pour sélectionner le bloc source.

## Description

### Exigence vérifiable

**COMP-CODEMAP-01** garantit une partie de la correspondance source (SPEC-62).

### Scénario de test

- Fichier de test : [`tests/components/codeMap.test.ts`](../../tests/components/codeMap.test.ts)
- Nom / identification : `permet de cliquer sur une ligne C++ pour sélectionner le bloc source`
- Préconditions : blocks du programme et store Pinia.
- Résultat attendu : code valide et sélection cohérente.

## Contraintes et limites

L’instrumentation temporaire ne doit jamais arriver jusqu’au compilateur C++.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/62-correspondance-blocs-cpp.md) · [Test](../../tests/components/codeMap.test.ts)
