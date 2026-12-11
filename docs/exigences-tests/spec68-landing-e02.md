---
id: "SPEC68-LANDING-E02"
titre: "Exigence de test — landing page: the landing hero never overflows horizontally"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: the landing hero never overflows horizontally

## Contexte

Revue Codex de la PR #106 : entre 1101 et 1503 px de viewport, la colonne
texte du hero (560 px) et l'aperçu de l'éditeur (832 px), tous deux non
rétrécissables, débordaient horizontalement avec le gap et le padding de
page, y compris au viewport desktop 1440 px. L'aperçu doit rétrécir au lieu
de déborder, la mise en page empilée restant réservée aux écrans ≤ 1100 px.

## Objectifs

Valider automatiquement : the landing hero never overflows horizontally.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-02: the landing hero never overflows horizontally`
- Résultat attendu : aux viewports 1440, 1280 et 1101 px, la landing s'affiche sans débordement horizontal (`scrollWidth` du document ≤ largeur du viewport) et le titre du hero reste visible.

## Contraintes et limites

Le rendu doit rester sûr et respecter les routes statiques réellement émises par le build
(`dist/index.html`, `dist/editor/index.html`), sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`. Le cas échouait avant le correctif de la revue Codex de la PR #106.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
