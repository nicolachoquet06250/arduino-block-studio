---
id: "SPEC67-E01"
titre: "Exigence de test — e2e: compiling with embedding then importing the hex recreates the project"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — e2e: compiling with embedding then importing the hex recreates the project

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : parcours complet dans le navigateur, compilation avec embarquement puis import du `.hex` produit.

## Objectifs

Vérifier « e2e: compiling with embedding then importing the hex recreates the project » automatiquement.

## Description

- Fichier de test : [`tests/e2e/import.spec.ts`](../../tests/e2e/import.spec.ts)
- Nom / identification : `e2e: compiling with embedding then importing the hex recreates the project`
- Identifiant : `SPEC67-E01`
- Niveau : Playwright E2E
- Préconditions : navigateur Chromium ; application démarrée ; projet Blink ; compilation WebAssembly disponible
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

L'aller-retour est exact : l'arbre décodé est comparé bloc par bloc à l'arbre d'origine ; l'import n'a lieu que dans le flux de création de projet.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/e2e/import.spec.ts) · [Spécification](../specifications/67-import-hex.md)
