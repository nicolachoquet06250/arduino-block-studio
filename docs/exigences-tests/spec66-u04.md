---
id: "SPEC66-U04"
titre: "Exigence de test — ino import: untranslatable lines are listed in the import report"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: untranslatable lines are listed in the import report

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : rapport d'import sans perte silencieuse, illustré par le cas du distributeur de croquettes (bibliothèques HX711, DS3231, LiquidCrystal_I2C).

## Objectifs

Vérifier « ino import: untranslatable lines are listed in the import report » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: untranslatable lines are listed in the import report`
- Identifiant : `SPEC66-U04`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch contenant des appels de bibliothèques tierces, un `String` et un `delayMicroseconds`
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Chaque ligne non traduisible figure dans le rapport avec son numéro de ligne, son texte source et un motif ; rien n'est perdu silencieusement.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
