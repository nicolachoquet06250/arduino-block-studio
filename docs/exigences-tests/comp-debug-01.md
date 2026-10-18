---
id: "COMP-DEBUG-01"
titre: "Exigence de test — affiche le point d’arrêt sur un bloc et le retrouve dans le panneau"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — affiche le point d’arrêt sur un bloc et le retrouve dans le panneau

## Contexte

Le moteur de simulation offre désormais un débogage visuel avec pause et pas-à-pas.

## Objectifs

Vérifier : affiche le point d’arrêt sur un bloc et le retrouve dans le panneau.

## Description

### Exigence vérifiable

**COMP-DEBUG-01** couvre ce comportement de la SPEC-61.

### Scénario de test

- Fichier de test : [`tests/components/debugger.test.ts`](../../tests/components/debugger.test.ts)
- Nom / identification : `affiche le point d’arrêt sur un bloc et le retrouve dans le panneau`
- Préconditions : Pinia et composants initialisés.
- Résultat attendu : contrôle de simulation conforme à SPEC-61.

## Contraintes et limites

Le débogage ne commande jamais le firmware Arduino physique.

## Validation

`npm run test:requirements:check`, `npm run test:coverage`.

## Références

[Spécification](../specifications/61-debogage-pas-a-pas.md) · [Test](../../tests/components/debugger.test.ts)
