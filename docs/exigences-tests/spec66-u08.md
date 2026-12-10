---
id: "SPEC66-U08"
titre: "Exigence de test — ino import: files larger than 2 MB are rejected"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — ino import: files larger than 2 MB are rejected

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : limite de taille alignée sur l'import JSON de [SPEC-56](../specifications/56-gestion-projets.md).

## Objectifs

Vérifier « ino import: files larger than 2 MB are rejected » automatiquement.

## Description

- Fichier de test : [`tests/unit/inoImport.test.ts`](../../tests/unit/inoImport.test.ts)
- Nom / identification : `ino import: files larger than 2 MB are rejected`
- Identifiant : `SPEC66-U08`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ; source `.ino` de plus de 2 Mo
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Le refus a lieu avant l'analyse, avec un message explicite ; aucun projet n'est créé.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/unit/inoImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
