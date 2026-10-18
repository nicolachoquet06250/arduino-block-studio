---
id: "E2E-ADV01"
titre: "Exigence de test — advanced palette blocks and simulated digital serial inputs are accessible"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — advanced palette blocks and simulated digital serial inputs are accessible

## Contexte

L'interface doit permettre l'insertion des dix nouveaux blocs et l'interaction avec les entrées virtuelles du simulateur.

## Objectifs

Valider la présence des dix boutons de palette et des contrôles d'entrée numérique et série sur desktop, tablette et mobile.

## Description

### Exigence et résultat attendu

Les dix blocs restent accessibles. Une entrée digitale virtuelle peut être basculée et un octet série envoyé. Les légendes et unités des champs gardent une taille de 10 px sur tablette et desktop, et passent à 9 px uniquement sur smartphone (≤ 600 px), en cohérence avec les blocs compacts.

### Réalisation automatisée

- Fichier de test : [`tests/e2e/advancedBlocks.spec.ts`](../../tests/e2e/advancedBlocks.spec.ts)
- Nom / identification : `E2E-ADV01: advanced palette blocks and simulated digital serial inputs are accessible`
- Identifiant : `E2E-ADV01`
- Niveau : Playwright Chromium
- Préconditions : distribution Vite servie
- Résultat attendu : assertions sur la palette et les entrées virtuelles satisfaites

### Traçabilité

[Spécification SPEC-50](../specifications/50-blocs-avances-arduino.md).

## Contraintes et limites

Il s'agit d'une simulation d'interface, pas d'une carte Arduino physique.

## Validation

Exécuter `npm run test:e2e` et `npm run test:requirements:check`.

## Références

[Spécification](../specifications/50-blocs-avances-arduino.md) · [Test](../../tests/e2e/advancedBlocks.spec.ts) · [Registre](README.md)
