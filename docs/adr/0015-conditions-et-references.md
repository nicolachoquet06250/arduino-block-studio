---
id: ADR-0015
titre: "ADR-0015 — Chaînes conditionnelles et références"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0015 — Chaînes conditionnelles et références

## Contexte

Les conditions et expressions doivent pouvoir se composer sans produire des placements invalides.

## Objectifs

Préserver les chaînes conditionnelles et permettre les références vers des variables et constantes.

## Description

### Décision constatée

Les branches Si, Sinon Si et Sinon occupent des positions immédiatement voisines. Un seul Sinon Si peut suivre le Si, lui-même éventuellement suivi de Sinon. Les champs scalaires acceptent des références typées et verrouillées en mode Utilisation.

### Conséquences

Les insertions, déplacements et suppressions sont validés dans Pinia, indépendamment du drag-and-drop. Une référence de champ conserve le bloc source et émet son identifiant C++ sûr.

### Autres options

Les expressions en texte libre sans contrôle d’adjacence ont été écartées.

## Contraintes et limites

Le simulateur interprète seulement les opérations prises en charge. La génération de code ne vaut pas compilation matérielle.

## Validation

Tests unitaires de placement, de référence, de génération Arduino et de simulation. CI GitHub Actions.

## Références

src/types/blocks.ts · src/stores/workspace.ts · src/services/arduinoCode.ts · src/composables/useSimulationClock.ts
