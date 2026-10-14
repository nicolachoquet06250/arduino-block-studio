---
id: ADR-0003
titre: "ADR-0003 — Composables pour la logique UI transversale"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0003 — Composables pour la logique UI transversale

## Contexte

Le drag-and-drop, les timers, l’export et les toasts ont des effets attachés aux composants.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Isoler `useBlockDnD`, `useSimulationClock`, `useCodeExport` et `useToast` dans `src/composables/`.

### Conséquences

Réutilisation des comportements ; les timers sont gérés avec les hooks de cycle de vie Vue ; les stores restent centrés sur les données et mutations.

### Autres options

Les composables ne constituent pas des services backend ; ils requièrent un contexte d’exécution Vue/Pinia pour certains effets.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Repérer `onScopeDispose`, `watch` et les appels aux actions des stores.

## Références

[Composables](../../src/composables/) · [Stores](../../src/stores/)
