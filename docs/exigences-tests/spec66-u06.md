---
id: "SPEC66-U06"
titre: "Exigence de test — ino import: for while and if else chains rebuild nested blocks"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: for while and if else chains rebuild nested blocks

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : reconstruction des structures de contrôle imbriquées.

## Objectifs

Vérifier « ino import: for while and if else chains rebuild nested blocks » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: for while and if else chains rebuild nested blocks`
- Identifiant : `SPEC66-U06`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; sketch avec boucle `for` canonique, `while`, et chaîne `if` / `else if` / `else` imbriquée dans `loop()`
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

La chaîne conditionnelle reste contiguë (`if → else_if* → else?`) sans bloc ordinaire intercalé, conformément à [ADR-0004](../adr/0004-modele-arborescent.md).

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
