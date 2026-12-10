---
id: "SPEC67-C01"
titre: "Exigence de test — component: compilation modal offers the opt-in block model embedding"
type: specification
statut: en cours
mise_a_jour: 2026-12-10
---

# Exigence de test — component: compilation modal offers the opt-in block model embedding

## Contexte

Import `.hex` vers les blocs ([SPEC-67](../specifications/67-import-hex.md)) : case à cocher d'embarquement dans la modale de compilation, décochée par défaut.

## Objectifs

Vérifier « component: compilation modal offers the opt-in block model embedding » automatiquement.

## Description

- Fichier de test : [`tests/components/projectsImport.test.ts`](../../tests/components/projectsImport.test.ts)
- Nom / identification : `component: compilation modal offers the opt-in block model embedding`
- Identifiant : `SPEC67-C01`
- Niveau : Vitest composant
- Préconditions : modale de compilation montée (`src/components/CompilationModal.vue`)
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

L'option est décochée par défaut à chaque ouverture ; elle ne modifie pas les firmwares compilés sans elle.

## Validation

Le fichier de test et le cas n'existent pas encore au moment de la rédaction : ils doivent être créés par l'agent d'implémentation. Tant qu'ils n'existent pas, `npm run test:requirements:check` signale cette exigence comme non reliée. Aucun succès de test n'est affirmé ici.

## Références

[Test](../../tests/components/projectsImport.test.ts) · [Spécification](../specifications/67-import-hex.md)
