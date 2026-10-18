---
id: "UNIT-WIRING-01"
titre: "Exigence de test — valide les ports matériels, l’alimentation et les connexions importées"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — valide les ports matériels, l’alimentation et les connexions importées

## Contexte

Le circuit logique Arduino Uno R3 est représenté en SVG et sauvegardé par projet.

## Objectifs

Vérifier : valide les ports matériels, l’alimentation et les connexions importées.

## Description

### Exigence vérifiable

**UNIT-WIRING-01** valide un comportement de SPEC-64.

### Scénario de test

- Fichier de test : [`tests/unit/wiringEditor.test.ts`](../../tests/unit/wiringEditor.test.ts)
- Nom / identification : `valide les ports matériels, l’alimentation et les connexions importées`
- Préconditions : composants ou projet Pinia initialisés.
- Résultat attendu : connexions valides et représentation cohérente.

## Contraintes et limites

Le schéma n'est pas une simulation électrique ou une preuve de sécurité matérielle.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/unit/wiringEditor.test.ts)
