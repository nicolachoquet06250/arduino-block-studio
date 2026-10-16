---
id: "ADV-U06"
titre: "Exigence de test — advanced blocks: boolean logic composes nested comparisons with short circuit"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — advanced blocks: boolean logic composes nested comparisons with short circuit

## Contexte

La palette Arduino doit combiner les nouveaux blocs avec les expressions typées, les fonctions et le simulateur.

## Objectifs

Valider le comportement : boolean logic composes nested comparisons with short circuit.

## Description

### Exigence et résultat attendu

Le comportement « boolean logic composes nested comparisons with short circuit » est vérifié automatiquement, y compris la génération C++ et/ou l'exécution simulée.

### Réalisation automatisée

- Fichier de test : [`tests/unit/extraBlocks.test.ts`](../../tests/unit/extraBlocks.test.ts)
- Nom / identification : `advanced blocks: boolean logic composes nested comparisons with short circuit`
- Identifiant : `ADV-U06`
- Niveau : Vitest unitaire
- Préconditions : store Pinia isolé
- Résultat attendu : assertions du test associées validées

### Traçabilité

[Spécification SPEC-50](../specifications/50-blocs-avances-arduino.md).

## Contraintes et limites

La simulation reste pédagogique ; le compilateur cible uniquement Arduino Uno R3.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check` et la CI.

## Références

[Spécification](../specifications/50-blocs-avances-arduino.md) · [Test](../../tests/unit/extraBlocks.test.ts) · [Registre](README.md)
