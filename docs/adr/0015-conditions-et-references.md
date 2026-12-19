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

Les branches Si, Sinon Si et Sinon occupent des positions immédiatement voisines. Une suite de zéro à plusieurs `Sinon Si` peut suivre le `Si`, elle-même éventuellement suivie d'un seul `Sinon` final. La grammaire est `if → elseif* → else?` ; toutes les branches doivent rester immédiatement adjacentes. Les champs scalaires acceptent des références typées et verrouillées en mode Utilisation.

### Conséquences

Les insertions, déplacements et suppressions sont validés dans Pinia, indépendamment du drag-and-drop. Plusieurs `elseif` peuvent être insérés ou réordonnés sans briser la chaîne ; supprimer un `if` élimine tous les `elseif` et le `else` liés. Les blocs Variable/Constante et leurs références de champ en mode Utilisation proposent exclusivement des déclarations existantes via un `select` typé. Les blocs Variable en mode Assignation utilisent exactement le même mécanisme de sélection parmi les variables initialisées, jamais les constantes ; une saisie de nom arbitraire est refusée. Une référence de champ conserve le bloc source et émet son identifiant C++ sûr.

### Autres options

Les expressions en texte libre sans contrôle d’adjacence ont été écartées.

## Contraintes et limites

Le simulateur interprète seulement les opérations prises en charge. La génération de code ne vaut pas compilation matérielle.

## Validation

Tests unitaires de placement, de référence, de génération Arduino et de simulation. CI GitHub Actions.

## Références

shared/types/blocks.ts · app/stores/workspace.ts · app/services/arduinoCode.ts · app/composables/useSimulationClock.ts
