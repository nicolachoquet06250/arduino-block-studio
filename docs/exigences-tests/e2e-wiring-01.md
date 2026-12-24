---
id: "E2E-WIRING-01"
titre: "Exigence de test — édition du circuit Arduino Uno sur les formats desktop, tablette et mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — édition du circuit Arduino Uno sur les formats desktop, tablette et mobile

## Contexte

Le schéma doit rester accessible sur tous les formats d'écran de l'application.

## Objectifs

Vérifier que deux récupérations conservent une LED et le code de Blink, puis tester l’ajout manuel d’une seconde LED, les quatre câbles SVG, le changement de broche et la fermeture.

## Description

Sur un système sombre, choisir le thème clair et vérifier les couleurs de l’en-tête, du pied de page, du fond du schéma et de la grille.

En démo, modifier le montage et vérifier que l’export SVG est désactivé. Le rechargement retrouve le circuit initial sans écriture locale.

### Exigence vérifiable

**E2E-WIRING-01** : comportement interactif disponible sans adaptation manuelle sur desktop, tablette et mobile.

### Scénario de test

- Fichier de test : [`tests/e2e/wiring.spec.ts`](../../tests/e2e/wiring.spec.ts)
- Nom / identification : `E2E-WIRING-01: édition du circuit Arduino Uno sur les formats desktop, tablette et mobile`
- Préconditions : l'application et les projets sont initialisés dans Chromium.
- Résultat attendu : les connexions se mettent à jour. Sur tablette et mobile, le canvas rejoint les deux barres de page. La palette, l’inspecteur et les alertes se déplient et se referment.

## Contraintes et limites

Le contrôle ne vérifie pas un montage physique sous tension.

## Validation

`npm run test:requirements:check` et `npm run test:e2e`.

## Références

[Spécification](../specifications/64-editeur-cablage.md) · [Test](../../tests/e2e/wiring.spec.ts)
