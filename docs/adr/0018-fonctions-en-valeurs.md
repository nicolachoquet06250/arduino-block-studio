---
id: ADR-0018
titre: "ADR-0018 — Appels de fonctions comme expressions"
type: adr
statut: adopté
mise_a_jour: 2026-10-15
---

# ADR-0018 — Appels de fonctions comme expressions

## Contexte

Les fonctions définies dans des onglets doivent aussi produire des valeurs pour les champs existants et les appels imbriqués.

## Objectifs

Préserver la copie des blocs, les liaisons par ID et une génération C++ correcte malgré les évolutions de signature.

## Description

### Décision constatée

Un appel de fonction utilisé comme expression est une valeur typée avec `functionId` et `args`. Il utilise les identifiants stables des paramètres, plutôt que les noms, tout en générant leur libellé explicite en C++. Les éditeurs d'arguments sont récursifs avec une limite de profondeur. Les fonctions restent appelables comme instructions indépendantes.

### Conséquences

Les expressions sont clonées au dépôt et lors des mutations ; ajouter ou supprimer un paramètre synchronise aussi les appels imbriqués. Le C++ émet les prototypes avant les premières utilisations, puis les appels comme des expressions. Le simulateur exécute le corps de la fonction dans une portée locale et récupère le Return.

### Autres options

L'intégration sous forme de texte C++ brut et le déplacement du bloc source dans un champ ont été écartés : ces options rendraient les paramètres et les retours impossibles à maintenir automatiquement.

## Contraintes et limites

La simulation est pédagogique ; l'évaluation récursive est plafonnée et seuls les champs scalaires compatibles acceptent les appels.

## Validation

Tests Vitest, composants Vue, E2E Playwright, couverture V8 et build Vite avec exigences de tests individuelles.

## Références

[SPEC-45](../specifications/45-fonctions-en-valeurs.md) · [Types](../../shared/types/blocks.ts) · [Store](../../app/stores/workspace.ts)
