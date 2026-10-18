---
id: "UNIT-SERIALMON-01"
titre: "Exigence de test — decode les lignes UTF-8 reçues par fragments"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — decode les lignes UTF-8 reçues par fragments

## Contexte

La communication série physique doit rester distincte du simulateur et du téléversement AVR.

## Objectifs

decode les lignes UTF-8 reçues par fragments.

## Description

### Exigence vérifiable

**UNIT-SERIALMON-01** valide la fonctionnalité USB.

### Scénario de test

- Fichier de test : [`tests/unit/serialMonitor.test.ts`](../../tests/unit/serialMonitor.test.ts)
- Nom / identification : `decode les lignes UTF-8 reçues par fragments`
- Préconditions : stores et composants isolés.
- Résultat attendu : comportement validé.

## Contraintes et limites

La vérification sur carte physique demeure distincte des tests automatisés.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/58-moniteur-serie-usb.md) · [Test](../../tests/unit/serialMonitor.test.ts)
