---
id: "UNIT-DEBUG-01"
titre: "Exigence de test — active et retire les points d’arrêt sans doublons"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — active et retire les points d’arrêt sans doublons

## Contexte

Le moteur de simulation offre désormais un débogage visuel avec pause et pas-à-pas.

## Objectifs

Vérifier : active et retire les points d’arrêt sans doublons.

## Description

### Exigence vérifiable

**UNIT-DEBUG-01** couvre ce comportement de la SPEC-61.

### Scénario de test

- Fichier de test : [`tests/unit/debugger.test.ts`](../../tests/unit/debugger.test.ts)
- Nom / identification : `active et retire les points d’arrêt sans doublons`
- Préconditions : Pinia et composants initialisés.
- Résultat attendu : contrôle de simulation conforme à SPEC-61.

## Contraintes et limites

Le débogage ne commande jamais le firmware Arduino physique.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/61-debogage-pas-a-pas.md) · [Test](../../tests/unit/debugger.test.ts)
