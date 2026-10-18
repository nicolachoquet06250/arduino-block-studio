---
id: "E2E-WIRING-01"
titre: "Exigence de test — édition du circuit Arduino Uno sur les formats desktop, tablette et mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — édition du circuit Arduino Uno sur les formats desktop, tablette et mobile

## Contexte

Le schéma doit rester accessible sur tous les formats d'écran de l'application.

## Objectifs

Vérifier l'ouverture du schéma, l'ajout d'une LED, deux câbles SVG, la modification de broche et la fermeture.

## Description

### Exigence vérifiable

**E2E-WIRING-01** : comportement interactif disponible sans adaptation manuelle sur desktop, tablette et mobile.

### Scénario de test

- Fichier de test : [`tests/e2e/wiring.spec.ts`](../../tests/e2e/wiring.spec.ts)
- Nom / identification : `E2E-WIRING-01: édition du circuit Arduino Uno sur les formats desktop, tablette et mobile`
- Préconditions : l'application et les projets sont initialisés dans Chromium.
- Résultat attendu : les connexions se mettent à jour et le panneau peut être fermé.

## Contraintes et limites

Le contrôle ne vérifie pas un montage physique sous tension.

## Validation

`npm run test:requirements:check` et `npm run test:e2e`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/e2e/wiring.spec.ts)
