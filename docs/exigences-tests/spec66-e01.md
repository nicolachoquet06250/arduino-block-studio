---
id: "SPEC66-E01"
titre: "Exigence de test — e2e: creating a project from an ino file opens the rebuilt workspace"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — e2e: creating a project from an ino file opens the rebuilt workspace

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : parcours complet dans le navigateur, de la sélection du fichier à l'ouverture du projet reconstruit.

## Objectifs

Vérifier « e2e: creating a project from an ino file opens the rebuilt workspace » automatiquement.

## Description

- Fichier de test : [`tests/e2e/import.spec.ts`](../../tests/e2e/import.spec.ts)
- Nom / identification : `e2e: creating a project from an ino file opens the rebuilt workspace`
- Identifiant : `SPEC66-E01`
- Niveau : Playwright E2E
- Préconditions : navigateur Chromium ; application démarrée ; fichier `.ino` Blink disponible
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

L'import n'a lieu que dans le flux de création de projet ; le workspace ouvert contient les blocs reconstruits.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/e2e/import.spec.ts) · [Spécification](../specifications/66-import-ino.md)
