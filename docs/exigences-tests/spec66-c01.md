---
id: "SPEC66-C01"
titre: "Exigence de test — component: project creation modal offers ino and hex import choices"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — component: project creation modal offers ino and hex import choices

## Contexte

Import `.ino` et `.hex` uniquement à la création de projet ([ADR-0022](../adr/0022-import-creation-projet-uniquement.md)) : point d'entrée unique dans la modale « Mes projets ».

## Objectifs

Vérifier « component: project creation modal offers ino and hex import choices » automatiquement.

## Description

- Fichier de test : [`tests/components/projectsImport.test.ts`](../../tests/components/projectsImport.test.ts)
- Nom / identification : `component: project creation modal offers ino and hex import choices`
- Identifiant : `SPEC66-C01`
- Niveau : Vitest composant
- Préconditions : modale « Mes projets » montée (`src/components/ProjectsModal.vue`) ; aucun projet ouvert
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Les choix d'import `.ino` et `.hex` sont présentés dans la zone de création, à côté de « projet vide » et des exemples ; aucun bouton d'import n'existe dans l'éditeur d'un projet ouvert.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/components/projectsImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
