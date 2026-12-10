---
id: "SPEC66-U03"
titre: "Exigence de test — ino import: variables constants and functions keep exact types"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: variables constants and functions keep exact types

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : inférence et conservation des types stricts ([SPEC-46](../specifications/46-validation-stricte-types-valeurs.md)).

## Objectifs

Vérifier « ino import: variables constants and functions keep exact types » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: variables constants and functions keep exact types`
- Identifiant : `SPEC66-U03`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch avec déclarations `int`, `float`, `bool`, `unsigned long`, constante et fonction typée avec paramètres
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Les onze types Arduino stricts sont distincts, y compris `int` / `unsigned int` et `float` / `double` ; `String` et les classes ne sont pas supportés.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
