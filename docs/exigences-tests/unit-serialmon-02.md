---
id: "UNIT-SERIALMON-02"
titre: "Exigence de test — empêche le téléversement pendant la réservation du port série"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — empêche le téléversement pendant la réservation du port série

## Contexte

La communication série physique doit rester distincte du simulateur et du téléversement AVR.

## Objectifs

empêche le téléversement pendant la réservation du port série.

## Description

### Exigence vérifiable

**UNIT-SERIALMON-02** valide la fonctionnalité USB.

### Scénario de test

- Fichier de test : [`tests/unit/serialMonitor.test.ts`](../../tests/unit/serialMonitor.test.ts)
- Nom / identification : `empêche le téléversement pendant la réservation du port série`
- Préconditions : stores et composants isolés.
- Résultat attendu : comportement validé.

## Contraintes et limites

La vérification sur carte physique demeure distincte des tests automatisés.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/58-moniteur-serie-usb.md) · [Test](../../tests/unit/serialMonitor.test.ts)
