---
id: "UNIT-WIRING-05"
titre: "Exigence de test — répercute une broche de schéma sur un bloc existant lié"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — répercute une broche de schéma sur un bloc existant lié

## Contexte

Le circuit logique Arduino Uno R3 est représenté en SVG et sauvegardé par projet.

## Objectifs

Vérifier que deux récupérations préservent les blocs du programme et qu’une modification explicite de broche met à jour le bloc lié.

## Description

### Exigence vérifiable

**UNIT-WIRING-05** valide un comportement de SPEC-64.

### Scénario de test

- Fichier de test : [`tests/unit/wiringEditor.test.ts`](../../tests/unit/wiringEditor.test.ts)
- Nom / identification : `répercute une broche de schéma sur un bloc existant lié`
- Préconditions : composants ou projet Pinia initialisés.
- Résultat attendu : connexions valides et représentation cohérente.

## Contraintes et limites

Le schéma n'est pas une simulation électrique ou une preuve de sécurité matérielle.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/unit/wiringEditor.test.ts)
