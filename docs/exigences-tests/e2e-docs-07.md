---
id: "E2E-DOCS-07"
titre: "Exigence de test — documentation footer content is vertically centered on every screen size"
type: specification
statut: implémenté
mise_a_jour: 2026-10-18
---

# Exigence de test — documentation footer content is vertically centered on every screen size

## Contexte

Le pied de page des fiches de documentation contient un libellé à gauche et un lien vers la source Markdown à droite.

## Objectifs

Vérifier que ces deux éléments sont centrés verticalement dans le conteneur flex, sans débordement lorsque la largeur est limitée.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/docs.spec.ts`](../../tests/e2e/docs.spec.ts)
- Nom / identification : `E2E-DOCS-07: documentation footer content is vertically centered on every screen size`
- Résultat attendu : `align-items: center`, hauteur calculée de `45px`, `padding-top: 0px`, chaque élément reste à l'intérieur du footer et, lorsqu'ils sont sur la même ligne, leurs centres verticaux correspondent.

## Contraintes et limites

Aucun changement des contenus Markdown, du thème, des URLs ou des interactions de l'éditeur.

## Validation

Exécuter `npm run test:e2e` sur les configurations desktop, tablette et mobile.

## Références

[`SPEC-54`](../specifications/54-portail-documentation-web.md) · [Registre des exigences](README.md)
