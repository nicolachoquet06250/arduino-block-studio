---
id: ADR-0002
titre: "ADR-0002 — État dans des Pinia setup stores"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0002 — État dans des Pinia setup stores

## Contexte

L’éditeur possède plusieurs domaines d’état mutables partagés par les composants.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Trois stores de composition `defineStore(id, () => { ... })` : `workspace`, `simulator`, `ui`.

### Conséquences

Mutation centralisée des blocs, états périphériques et préférences d’affichage ; les composants réagissent à leurs refs.

### Autres options

Il n’y a pas de couche persistée ni de store monolithique ; le choix de Pinia est lisible dans le code, mais pas d’argumentaire historique.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Inspecter le type de `defineStore` des trois stores et la souscription des composants.

## Références

[workspace.ts](../../src/stores/workspace.ts) · [simulator.ts](../../src/stores/simulator.ts) · [ui.ts](../../src/stores/ui.ts)
