---
id: "SPEC66-U09"
titre: "Exigence de test — ino import: literal define macros materialize as initialized constants"
type: specification
statut: en cours
mise_a_jour: 2026-12-11
---

# Exigence de test — ino import: literal define macros materialize as initialized constants

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : régression de la revue Codex de la PR #104 (corruption silencieuse à l'import).

## Objectifs

Vérifier « ino import: literal define macros materialize as initialized constants » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: literal define macros materialize as initialized constants`
- Identifiant : `SPEC66-U09`
- Niveau : Vitest unitaire
- Préconditions : Sketch avec `#define LED 13` utilisé par `pinMode` et `digitalWrite` dans `setup()` / `loop()`
- Résultat attendu : Un bloc `constant` initialisé à 13 est créé et le code régénéré contient `const int ab_const_LED = 13;`, jamais une constante synthétisée à 0 (régression revue Codex PR #104).

## Contraintes et limites

Le critère est la préservation de la sémantique après régénération par `generateArduinoCode`, pas seulement la forme des blocs reconstruits.

## Validation

Exécuter `npx vitest run tests/unit/inoImport.test.ts` : le cas doit passer. Il échouait avant le correctif de la revue Codex.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
