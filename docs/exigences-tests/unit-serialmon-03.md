---
id: "UNIT-SERIALMON-03"
titre: "Exigence de test — refuse de se connecter sans port autorisé et borne le journal"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — refuse de se connecter sans port autorisé et borne le journal

## Contexte

La communication série physique doit rester distincte du simulateur et du téléversement AVR.

## Objectifs

refuse de se connecter sans port autorisé et borne le journal.

## Description

### Exigence vérifiable

**UNIT-SERIALMON-03** valide la fonctionnalité USB.

### Scénario de test

- Fichier de test : [`tests/unit/serialMonitor.test.ts`](../../tests/unit/serialMonitor.test.ts)
- Nom / identification : `refuse de se connecter sans port autorisé et borne le journal`
- Préconditions : stores et composants isolés.
- Résultat attendu : comportement validé.

## Contraintes et limites

La vérification sur carte physique demeure distincte des tests automatisés.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/58-moniteur-serie-usb.md) · [Test](../../tests/unit/serialMonitor.test.ts)
