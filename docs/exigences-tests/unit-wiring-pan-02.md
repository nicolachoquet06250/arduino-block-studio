---
id: "UNIT-WIRING-PAN-02"
titre: "Exigence de test — active le déplacement tactile après un appui long"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-19"
---

# Exigence de test — active le déplacement tactile après un appui long

## Contexte

La navigation tactile doit distinguer l'appui long sur la grille du déplacement direct des composants.

## Objectifs

Vérifier qu'un appui long autorise le déplacement du fond du schéma.

## Description

### Exigence vérifiable

**UNIT-WIRING-PAN-02** teste le déclenchement tactile du déplacement de la vue.

### Scénario de test

- Fichier de test : [`tests/components/wiringPan.test.ts`](../../tests/components/wiringPan.test.ts)
- Nom / identification : `active le déplacement tactile après un appui long`
- Préconditions : viewport initial à l'origine.
- Résultat attendu : déplacement de 40 pixels après un appui long.

## Contraintes et limites

Le déplacement tactile sans appui long ne doit pas déclencher de navigation.

## Validation

`npm run test:components`, `npm run test:requirements:check` et Playwright.

## Références

[Éditeur de câblage](../specifications/64-editeur-cablage.md) · [Test](../../tests/components/wiringPan.test.ts)
