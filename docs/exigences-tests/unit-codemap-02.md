---
id: "UNIT-CODEMAP-02"
titre: "Exigence de test — localise la portion générée pour une instruction et la retrouve depuis sa ligne"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — localise la portion générée pour une instruction et la retrouve depuis sa ligne

## Contexte

Le C++ généré doit rester identique au code compilé tout en reliant ses lignes aux blocs.

## Objectifs

Vérifier : localise la portion générée pour une instruction et la retrouve depuis sa ligne.

## Description

### Exigence vérifiable

**UNIT-CODEMAP-02** garantit une partie de la correspondance source (SPEC-62).

### Scénario de test

- Fichier de test : [`tests/unit/codeMap.test.ts`](../../tests/unit/codeMap.test.ts)
- Nom / identification : `localise la portion générée pour une instruction et la retrouve depuis sa ligne`
- Préconditions : blocks du programme et store Pinia.
- Résultat attendu : code valide et sélection cohérente.

## Contraintes et limites

L’instrumentation temporaire ne doit jamais arriver jusqu’au compilateur C++.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/62-correspondance-blocs-cpp.md) · [Test](../../tests/unit/codeMap.test.ts)
