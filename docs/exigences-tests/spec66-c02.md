---
id: "SPEC66-C02"
titre: "Exigence de test — component: import preview shows the report before creating the project"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — component: import preview shows the report before creating the project

## Contexte

Import `.ino` vers les blocs ([SPEC-66](../specifications/66-import-ino.md)) : prévisualisation et rapport avant confirmation de la création.

## Objectifs

Vérifier « component: import preview shows the report before creating the project » automatiquement.

## Description

- Fichier de test : [`tests/components/projectsImport.test.ts`](../../tests/components/projectsImport.test.ts)
- Nom / identification : `component: import preview shows the report before creating the project`
- Identifiant : `SPEC66-C02`
- Niveau : Vitest composant
- Préconditions : modale « Mes projets » montée (`src/components/ProjectsModal.vue`) ; fichier `.ino` sélectionné avec au moins une ligne non traduisible
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Le projet n'est créé qu'après confirmation explicite face au rapport ; « Annuler » ne crée aucun projet.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/components/projectsImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
