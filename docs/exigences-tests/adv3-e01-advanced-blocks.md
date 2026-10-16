---
id: "ADV3-E01"
titre: "Exigence de test — browser compiles eleven advanced blocks into a real Uno firmware"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — browser compiles eleven advanced blocks into a real Uno firmware

## Contexte

Les onze nouvelles fonctionnalités Arduino sont soumises à la traçabilité et aux validations automatisées.

## Objectifs

Valider « browser compiles eleven advanced blocks into a real Uno firmware ».

## Description

### Réalisation automatisée

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `browser compiles eleven advanced blocks into a real Uno firmware`
- Identifiant : `ADV3-E01`
- Niveau : Playwright E2E compilation AVR WASM
- Préconditions : application ou store isolé
- Résultat attendu : assertions réussies

## Contraintes et limites

La simulation pédagogique ne valide pas le comportement physique du matériel.

## Validation

Exécuter les tests associés et le pipeline GitHub Actions avant fusion.

## Références

[Test](../../tests/e2e/compiler.spec.ts) · [Spécification](../specifications/52-onze-blocs-avances.md) · [Registre](README.md)
