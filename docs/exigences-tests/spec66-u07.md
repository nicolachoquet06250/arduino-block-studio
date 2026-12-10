---
id: "SPEC66-U07"
titre: "Exigence de test — ino import: type mismatches are rejected without silent loss"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: type mismatches are rejected without silent loss

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : application des règles strictes de types ([SPEC-46](../specifications/46-validation-stricte-types-valeurs.md)) à l'import.

## Objectifs

Vérifier « ino import: type mismatches are rejected without silent loss » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: type mismatches are rejected without silent loss`
- Identifiant : `SPEC66-U07`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch avec une initialisation de type incompatible (par exemple un `int` dans un `float` sans conversion explicite) et une référence de variable d'un autre type
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Une incompatibilité de type bloque le bloc concerné et reclasse sa ligne en non traduisible avec motif ; aucune correction silencieuse n'est appliquée.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
