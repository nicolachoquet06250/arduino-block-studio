---
id: "SPEC66-U12"
titre: "Exigence de test — ino import: function parameters restore shadowed globals"
type: specification
statut: en cours
mise_a_jour: 2026-12-11
---

# Exigence de test — ino import: function parameters restore shadowed globals

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : régression de la revue Codex de la PR #104 (corruption silencieuse à l'import).

## Objectifs

Vérifier « ino import: function parameters restore shadowed globals » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: function parameters restore shadowed globals`
- Identifiant : `SPEC66-U12`
- Niveau : Vitest unitaire
- Préconditions : Sketch `int x = 1; int f(int x) { return x; }` avec `delay(x)` dans `loop()`
- Résultat attendu : Aucune ligne non traduisible : le paramètre masque le global dans la fonction, puis le global est restauré et `delay(x)` référence la variable (régression revue Codex PR #104).

## Contraintes et limites

Le critère est la préservation de la sémantique après régénération par `generateArduinoCode`, pas seulement la forme des blocs reconstruits.

## Validation

Exécuter `npx vitest run tests/unit/inoImport.test.ts` : le cas doit passer. Il échouait avant le correctif de la revue Codex.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
