---
id: SPEC-07
titre: "SPEC-07 — Configuration et écriture des broches numériques"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-07 — Configuration et écriture des broches numériques

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

`pin_mode` choisit une broche parmi 13, 9, 6, 3, 2 et INPUT/OUTPUT. `digital_write` choisit la broche parmi 13, 9, 2 et l’état HIGH/LOW.

### Données et règles métier

Le générateur produit respectivement `pinMode` et `digitalWrite`. Le simulateur reflète l’écriture sur LED intégrée 13 et LED extérieure 9 ; `pin_mode` n’a pas d’effet visuel simulé.

### Erreurs et cas limites

Les valeurs hors sélection ne sont pas offertes par la palette. La vérification des capacités matérielles des broches n’est pas fournie.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester les LEDs du simulateur (`simulator.test.ts`) et inspecter le sketch d’un exemple Blink.

## Références

[blocks.ts](../../shared/data/blocks.ts) · [arduinoCode.ts](../../app/services/arduinoCode.ts) · [simulator.ts](../../app/stores/simulator.ts)
