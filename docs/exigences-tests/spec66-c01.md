---
id: "SPEC66-C01"
titre: "Exigence de test — component: project creation modal offers a single ino/hex import field"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — component: project creation modal offers ino and hex import choices

## Contexte

Import `.ino` et `.hex` uniquement à la création de projet ([ADR-0022](../adr/0022-import-creation-projet-uniquement.md)) : point d'entrée unique dans la modale « Mes projets ».

## Objectifs

Vérifier « component: project creation modal offers a single ino/hex import field » automatiquement.

## Description

- Fichier de test : [`tests/components/projectsImport.test.ts`](../../tests/components/projectsImport.test.ts)
- Nom / identification : `component: project creation modal offers a single ino/hex import field`
- Identifiant : `SPEC66-C01`
- Niveau : Vitest composant
- Préconditions : modale « Mes projets » montée (`app/components/ProjectsModal.vue`) ; aucun projet ouvert
- Résultat attendu : un seul bouton « Importer .ino/.hex », un seul champ fichier `accept=".ino,.hex"`, aucun des anciens boutons séparés, aucune création de projet par la simple présence du choix

## Contraintes et limites

Le choix d'import unique `.ino`/`.hex` (demande Nicolas 2026-12-18) est présenté dans la zone de création, à côté de « projet vide » et des exemples ; aucun bouton d'import n'existe dans l'éditeur d'un projet ouvert.

## Validation

Exécuter `npm run test:components` (fichier associé) et `npm run test:requirements:check`.

## Références

[Test](../../tests/components/projectsImport.test.ts) · [Spécification](../specifications/66-import-ino.md)
