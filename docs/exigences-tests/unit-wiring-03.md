---
id: "UNIT-WIRING-03"
titre: "Exigence de test — importe des périphériques compatibles depuis les blocs et évite les doublons"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — importe des périphériques compatibles depuis les blocs et évite les doublons

## Contexte

Le circuit logique Arduino Uno R3 est représenté en SVG et sauvegardé par projet.

## Objectifs

Vérifier que la récupération déduplique par type et broches de signal, reconnaît les composants manuels et signale les conflits sans déplacer les connexions.

## Description

### Exigence vérifiable

**UNIT-WIRING-03** valide un comportement de SPEC-64.

### Scénario de test

- Fichier de test : [`tests/unit/wiringEditor.test.ts`](../../tests/unit/wiringEditor.test.ts)
- Nom / identification : `importe des périphériques compatibles depuis les blocs et évite les doublons`
- Préconditions : composants ou projet Pinia initialisés.
- Résultat attendu : connexions valides et représentation cohérente.

## Contraintes et limites

Le schéma n'est pas une simulation électrique ou une preuve de sécurité matérielle.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/unit/wiringEditor.test.ts)
