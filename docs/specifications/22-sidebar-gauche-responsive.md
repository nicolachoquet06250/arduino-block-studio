---
id: "SPEC-22"
titre: "Panneau gauche repliable mobile et tablette"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Panneau gauche repliable mobile et tablette

## Contexte

Sur tablette et téléphone, le tiroir de blocs se superpose au programme pour préserver la surface de travail.

## Objectifs

Faciliter la recherche, la sélection d’une catégorie et le déplacement tactile d’un bloc.

## Description

À 1024 px et moins, la palette démarre fermée. Le bouton « Blocs » la déplie et la replie. Le fond masquant et la touche Échap ferment les tiroirs.

La palette mesure au plus 358 px et laisse au moins 32 px de marge sur un téléphone étroit. La navigation s’affiche au-dessus des résultats. Les icônes restent à gauche des libellés, y compris sur deux lignes. Les listes de catégories et de blocs défilent indépendamment. Sur les écrans de 510 px de hauteur ou moins, le tiroir entier défile.

## Contraintes et limites

Les essais Chromium en émulation tablette et mobile valident le comportement du tiroir. Safari sur iPad nécessite une vérification sur appareil physique.

## Validation

Exécuter les scénarios E2E-R02, E2E-R03, E2E-R05, E2E-R06, E2E-R07, E2E-R08, E2E-R13 et E2E-T06.

## Références

- [`app/pages/editor.vue`](../../app/pages/editor.vue)
- [`app/components/BlockPalette.vue`](../../app/components/BlockPalette.vue)
- [Maquette claire](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=97-536)
- [Maquette sombre](https://www.figma.com/design/sP4LQxKBlgLJ14WOjWWbs3?node-id=97-643)
