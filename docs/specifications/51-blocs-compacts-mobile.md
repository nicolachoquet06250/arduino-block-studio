---
id: "SPEC-51-MOBILE-COMPACT"
titre: "Blocs compacts dans l'éditeur sur smartphone"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Blocs compacts dans l'éditeur sur smartphone

## Contexte

La disposition de l'éditeur est adaptée aux écrans tactiles, mais les cartes, champs et blocs imbriqués occupent beaucoup de place sur smartphone.

## Objectifs

Afficher davantage d'instructions dans la largeur et la hauteur disponibles sur smartphone, sans modifier les actions, les champs, les catégories de couleurs ni la présentation des tablettes et ordinateurs.

## Description

### Comportement

Un media query CSS `(max-width: 600px)` dans les CSS Modules des composants du workspace réduit la densité visuelle des blocs. L’espace vertical entre titre et champs passe de 10 à 6 px. Le décalage d’un enfant passe de 23 à 17 px. Les boutons Supprimer deviennent toujours visibles en contexte mobile, sans nécessiter un hover.

Les éditeurs de champs et d'expressions restent fonctionnels, avec des dimensions et gaps plus contenus, et une hauteur minimale de 28 px pour les contrôles modifiés. Le workspace diminue uniquement ses marges et le gap inter-blocs à ces largeurs.

### Données et règles métier

L'arbre de blocs, les identifiants, les types, les valeurs, le DnD tactile et la génération C++ ne changent pas. Les couleurs viennent du CSS Module `app/assets/css/blockColors.module.css`.

### Erreurs et cas limites

Sur les blocs chargés en champs ou fortement imbriqués, le flex-wrap peut continuer à passer certains champs à la ligne. Les contrôles et valeurs restent éditables sans être supprimés par le mode compact.

## Contraintes et limites

La densité compacte est réservée aux écrans de 600 px ou moins. Les écrans tablettes entre 601 et 1024 px continuent d'utiliser la disposition responsive existante sans cartes compactes. Le geste tactile de déplacement et le délai d'appui long ne changent pas.

## Validation

Le scénario Playwright `E2E-R14` vérifie le CSS calculé sur téléphone (390 px) et tablette (820 px), y compris la visibilité du bouton de suppression. Les autres suites E2E vérifient la création, l'édition et le déplacement des blocs.

## Références

[`WorkspaceBlock.vue`](../../app/components/WorkspaceBlock.vue) · [`BlockFields.vue`](../../app/components/BlockFields.vue) · [`ExpressionValue.vue`](../../app/components/ExpressionValue.vue) · [`WorkspaceCanvas.vue`](../../app/components/WorkspaceCanvas.vue) · [Exigence E2E-R14](../exigences-tests/e2e-r14-compact-blocks-mobile-only.md)
