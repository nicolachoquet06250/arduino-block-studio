---
id: "COMP-CODEMAP-02"
titre: "Exigence de test — sélectionne le code C++ depuis le bouton d’un bloc, sans casser le bloc draggable"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — sélectionne le code C++ depuis le bouton d’un bloc, sans casser le bloc draggable

## Contexte

Le C++ généré doit rester identique au code compilé tout en reliant ses lignes aux blocs.

## Objectifs

Vérifier : sélectionne le code C++ depuis le bouton d’un bloc, sans casser le bloc draggable.

## Description

### Exigence vérifiable

**COMP-CODEMAP-02** garantit une partie de la correspondance source (SPEC-62).

### Scénario de test

- Fichier de test : [`tests/components/codeMap.test.ts`](../../tests/components/codeMap.test.ts)
- Nom / identification : `sélectionne le code C++ depuis le bouton d’un bloc, sans casser le bloc draggable`
- Préconditions : blocks du programme et store Pinia.
- Résultat attendu : code valide et sélection cohérente.

## Contraintes et limites

L’instrumentation temporaire ne doit jamais arriver jusqu’au compilateur C++.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/62-correspondance-blocs-cpp.md) · [Test](../../tests/components/codeMap.test.ts)
