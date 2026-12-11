---
id: "SPEC66-U13"
titre: "Exigence de test — ino import: switch fall-through is preserved by duplicating branch bodies"
type: specification
statut: en cours
mise_a_jour: 2026-12-11
---

# Exigence de test — ino import: switch fall-through is preserved by duplicating branch bodies

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : régression de la revue Codex de la PR #104 (corruption silencieuse à l'import).

## Objectifs

Vérifier « ino import: switch fall-through is preserved by duplicating branch bodies » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: switch fall-through is preserved by duplicating branch bodies`
- Identifiant : `SPEC66-U13`
- Niveau : Vitest unitaire
- Préconditions : Sketchs `switch` avec fall-through, étiquettes groupées, et `break` conditionnel dans un `if`
- Résultat attendu : Le corps des branches suivantes est dupliqué dans la branche qui enchaîne (les deux `digitalWrite` dans le `case 0` régénéré, corps partagé présent dans chaque étiquette groupée) ; le `break` conditionnel est listé non traduisible (régression revue Codex PR #104).

## Contraintes et limites

Le critère est la préservation de la sémantique après régénération par `generateArduinoCode`, pas seulement la forme des blocs reconstruits.

## Validation

Exécuter `npx vitest run tests/unit/inoImport.test.ts` : le cas doit passer. Il échouait avant le correctif de la revue Codex.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
