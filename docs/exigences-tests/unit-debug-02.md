---
id: "UNIT-DEBUG-02"
titre: "Exigence de test — s’arrête avant un bloc marqué puis permet le franchissement"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — s’arrête avant un bloc marqué puis permet le franchissement

## Contexte

Le moteur de simulation offre désormais un débogage visuel avec pause et pas-à-pas.

## Objectifs

Vérifier : s’arrête avant un bloc marqué puis permet le franchissement.

## Description

### Exigence vérifiable

**UNIT-DEBUG-02** couvre ce comportement de la SPEC-61.

### Scénario de test

- Fichier de test : [`tests/unit/debugger.test.ts`](../../tests/unit/debugger.test.ts)
- Nom / identification : `s’arrête avant un bloc marqué puis permet le franchissement`
- Préconditions : Pinia et composants initialisés.
- Résultat attendu : contrôle de simulation conforme à SPEC-61.

## Contraintes et limites

Le débogage ne commande jamais le firmware Arduino physique.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/61-debogage-pas-a-pas.md) · [Test](../../tests/unit/debugger.test.ts)
