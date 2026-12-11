---
id: "SPEC66-U10"
titre: "Exigence de test — ino import: descending for loops keep their step direction"
type: specification
statut: en cours
mise_a_jour: 2026-12-11
---

# Exigence de test — ino import: descending for loops keep their step direction

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : régression de la revue Codex de la PR #104 (corruption silencieuse à l'import).

## Objectifs

Vérifier « ino import: descending for loops keep their step direction » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: descending for loops keep their step direction`
- Identifiant : `SPEC66-U10`
- Niveau : Vitest unitaire
- Préconditions : Sketch avec `for (int i = 10; i > 0; i -= 2)` et forme générée d'une boucle personnalisée à pas négatif `(long)(-2)`
- Résultat attendu : La boucle descendante devient `decroissant` pas 2 et régénère `-abs((long)(2))` avec condition `i > (0)` ; la forme générée personnalisée conserve le pas signé -2 (régression revue Codex PR #104).

## Contraintes et limites

Le critère est la préservation de la sémantique après régénération par `generateArduinoCode`, pas seulement la forme des blocs reconstruits.

## Validation

Exécuter `npx vitest run tests/unit/inoImport.test.ts` : le cas doit passer. Il échouait avant le correctif de la revue Codex.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
