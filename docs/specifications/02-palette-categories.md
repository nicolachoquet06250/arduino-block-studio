---
id: SPEC-02
titre: "SPEC-02 — Palette de blocs et catégories"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-02 — Palette de blocs et catégories

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le panneau gauche liste les 11 définitions. Les boutons « Tous », « Structure », « Broches E/S », « Matrice », « Contrôle », « Moniteur » définissent `ui.category`, qui filtre immédiatement la palette. Un clic ajoute un bloc à la racine ; un drag depuis la palette crée un payload `add`.

### Données et règles métier

Catégories : `all`, `structure`, `io`, `display`, `control`, `serial`. Chaque définition contient une clé, un titre, une famille de couleur et éventuellement des champs.

### Erreurs et cas limites

Filtrer sur une catégorie sans blocs affichables ne produit aucune carte ; le code n’inclut pas de recherche textuelle.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester l’ajout depuis la palette et le changement de catégorie (`components.test.ts`).

## Références

[BlockPalette.vue](../../src/components/BlockPalette.vue) · [blocks.ts](../../src/data/blocks.ts) · [ui.ts](../../src/stores/ui.ts)
