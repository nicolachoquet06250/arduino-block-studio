---
id: SPEC-05
titre: "SPEC-05 — Édition typée des champs"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-05 — Édition typée des champs

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Chaque bloc d’instruction affiche les champs définis dans le catalogue : `<select>`, `<input type=text>`, `<input type=number>` ou grille de matrice. Les modifications mettent à jour le store et le sketch réactif.

### Données et règles métier

`BlockFields` convertit les options numériques en `number`; les inputs numériques sont bornés par `min`/`max` quand fournis. Toute option de sélection portant une valeur non vide doit présenter un libellé lisible : les libellés métier existants sont conservés (par exemple « Initialisation »), mais lorsqu'aucun texte spécifique n'est défini, le texte affiché est identique à la valeur de l'option. Cette règle s'applique aussi aux listes dynamiques des expressions. Le store ne modifie que les champs déclarés pour le type de bloc. Les tableaux sont clonés.

### Erreurs et cas limites

Champs inconnus et blocs inexistants sont refusés. Le générateur revalide indépendamment les bornes numériques.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester la mise à jour d’un champ et le recalcul du code ; vérifier les contrôles directement dans `BlockFields.vue`.

## Références

[BlockFields.vue](../../src/components/BlockFields.vue) · [blocks.ts](../../src/data/blocks.ts) · [workspace.ts](../../src/stores/workspace.ts)
