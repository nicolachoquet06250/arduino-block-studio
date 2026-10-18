---
id: "UNIT-WIRING-04"
titre: "Exigence de test — stocke le schéma dans chaque projet, l’exporte et recharge un projet historique sans schéma"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — stocke le schéma dans chaque projet, l’exporte et recharge un projet historique sans schéma

## Contexte

Le circuit logique Arduino Uno R3 est représenté en SVG et sauvegardé par projet.

## Objectifs

Vérifier : stocke le schéma dans chaque projet, l’exporte et recharge un projet historique sans schéma.

## Description

### Exigence vérifiable

**UNIT-WIRING-04** valide un comportement de SPEC-64.

### Scénario de test

- Fichier de test : [`tests/unit/wiringEditor.test.ts`](../../tests/unit/wiringEditor.test.ts)
- Nom / identification : `stocke le schéma dans chaque projet, l’exporte et recharge un projet historique sans schéma`
- Préconditions : composants ou projet Pinia initialisés.
- Résultat attendu : connexions valides et représentation cohérente.

## Contraintes et limites

Le schéma n'est pas une simulation électrique ou une preuve de sécurité matérielle.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/unit/wiringEditor.test.ts)
