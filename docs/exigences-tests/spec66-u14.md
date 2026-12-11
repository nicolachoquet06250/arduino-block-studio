---
id: "SPEC66-U14"
titre: "Exigence de test — ino import: braced switch branch bodies round-trip through export and reimport"
type: specification
statut: en cours
mise_a_jour: 2026-12-11
---

# Exigence de test — ino import: braced switch branch bodies round-trip through export and reimport

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : régression signalée par la revue Codex de la PR #105. Le correctif fall-through traitait tout `break` dans un bloc nu `{ ... }` comme conditionnel, alors que le générateur émet `case n: { ... break; }` : réimporter un sketch exporté par le Studio rejetait le `switch` entier comme non traduisible.

## Objectifs

Vérifier « ino import: braced switch branch bodies round-trip through export and reimport » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: braced switch branch bodies round-trip through export and reimport`
- Identifiant : `SPEC66-U14`
- Niveau : Vitest unitaire
- Préconditions : Sketch `switch` exporté par le Studio (corps de branche entre accolades), corps de branche entre accolades écrits à la main avec et sans `break`, et `break` conditionnel entre accolades
- Résultat attendu : Le sketch exporté se réimporte sans entrée non traduisible et régénère les trois branches avec leurs `delay` ; un corps entre accolades sans `break` enchaîne sur la branche suivante (fall-through préservé), un `break` inconditionnel entre accolades termine la branche ; le `break` conditionnel reste listé non traduisible (régression revue Codex PR #105).

## Contraintes et limites

Le critère est la préservation de la sémantique après régénération par `generateArduinoCode`, pas seulement la forme des blocs reconstruits.

## Validation

Exécuter `npx vitest run tests/unit/inoImport.test.ts` : le cas doit passer. Il échouait avant le correctif de la revue Codex de la PR #105.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
