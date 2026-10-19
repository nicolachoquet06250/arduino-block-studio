---
id: "COMP-CODE-TAB-ORDER-01"
titre: "Exigence de test — Code C++ précède Simulateur Arduino"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — Code C++ précède Simulateur Arduino

## Contexte

Le panneau d'inspection présente ses onglets dans un ordre stable.

## Objectifs

Mettre le code C++ en première position immédiatement avant le simulateur.

## Description

### Exigence vérifiable

L'ordre des deux premiers onglets est Code C++ puis Simulateur Arduino.

### Scénario de test

- Fichier de test : [`tests/components/codeTabOrder.test.ts`](../../tests/components/codeTabOrder.test.ts)
- Nom / identification : `affiche Code C++ juste avant Simulateur Arduino`
- Préconditions : panneau latéral monté.
- Résultat attendu : les deux premiers identifiants sont `tab-btn-code` et `tab-btn-sim`.

## Contraintes et limites

L'ordre des autres onglets ne change pas.

## Validation

`npm run test:components` et `npm run test:requirements:check`.

## Références

[Onglets](../specifications/21-onglets-sidebar.md) · [Test](../../tests/components/codeTabOrder.test.ts)
