---
id: "COMP-WIRING-01"
titre: "Exigence de test — ouvre le panneau natif et crée, configure puis retire une connexion Arduino Uno"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — ouvre le panneau natif et crée, configure puis retire une connexion Arduino Uno

## Contexte

Le circuit logique Arduino Uno R3 est représenté en SVG et sauvegardé par projet.

## Objectifs

Vérifier les opérations manuelles de câblage et la récupération d’un seul servomoteur pour trois commandes sur la même broche.

## Description

### Exigence vérifiable

**COMP-WIRING-01** valide un comportement de SPEC-64.

### Scénario de test

- Fichier de test : [`tests/components/wiringEditor.test.ts`](../../tests/components/wiringEditor.test.ts)
- Nom / identification : `ouvre le panneau natif et crée, configure puis retire une connexion Arduino Uno`
- Préconditions : composants ou projet Pinia initialisés.
- Résultat attendu : connexions valides et représentation cohérente.

## Contraintes et limites

Le schéma n'est pas une simulation électrique ou une preuve de sécurité matérielle.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/components/wiringEditor.test.ts)
