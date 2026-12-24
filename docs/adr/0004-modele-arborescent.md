---
id: ADR-0004
titre: "ADR-0004 — Arbre de blocs et conteneurs racines"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0004 — Arbre de blocs et conteneurs racines

## Contexte

Les structures `setup` et `loop` accueillent des instructions ordonnées.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Modéliser `Block.children` et `parentId`, avec `setup` / `loop` comme conteneurs ; stockage dans une liste racine Pinia.

### Conséquences

Ordre et imbrication sont visibles ; le déplacement corrige les indices et refuse les cycles, les parents illégaux et l’imbrication de conteneurs.

### Autres options

Le modèle permet des blocs racines hors conteneur ; le générateur les range implicitement dans `loop()`.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Tester le déplacement de racine à conteneur, la réorganisation et le refus d’un cycle.

## Références

[Types](../../shared/types/blocks.ts) · [Workspace](../../app/stores/workspace.ts) · [Tests](../../tests/unit/workspace.test.ts)
