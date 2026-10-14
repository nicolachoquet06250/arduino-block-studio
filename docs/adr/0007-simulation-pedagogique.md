---
id: ADR-0007
titre: "ADR-0007 — Simulation interprétée plutôt qu’émulation matériel"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0007 — Simulation interprétée plutôt qu’émulation matériel

## Contexte

L’application doit présenter un effet visuel des blocs sans dépendre d’une carte.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Interpréter les blocs supportés via `simulator.execute()` et ordonnancer par `useSimulationClock` avec `setTimeout`.

### Conséquences

Simulation rapide de sorties, servo, matrice et messages série ; le potentiomètre est une entrée virtuelle modifiable.

### Autres options

Pas d’équivalence temporelle ni fonctionnelle avec la puce Arduino. Les blocs non reconnus n’affectent pas l’affichage.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Inspecter `simulator.test.ts` et comparer les cases `execute` à la définition des blocs.

## Références

[Horloge](../../src/composables/useSimulationClock.ts) · [Store](../../src/stores/simulator.ts)
