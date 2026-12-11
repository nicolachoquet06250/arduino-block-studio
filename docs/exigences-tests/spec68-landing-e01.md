---
id: "SPEC68-LANDING-E01"
titre: "Exigence de test — landing page: homepage is the landing page and its calls to action open the editor"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: homepage is the landing page and its calls to action open the editor

## Contexte

La racine du site doit servir la landing page et `/editor/` l'éditeur, y compris en accès
direct sur GitHub Pages, avec des métadonnées sociales distinctes lisibles sans JavaScript.

## Objectifs

Valider automatiquement : the homepage is the landing page and its calls to action open the editor.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-01: the homepage is the landing page and its calls to action open the editor`
- Résultat attendu : les réponses HTTP de la racine et de `/editor/` contiennent des métadonnées Open Graph/X distinctes et les URLs correctes ; la racine affiche le titre, le logo et la capture de la landing ; un clic sur un appel à l'action navigue vers `/editor/` et monte l'éditeur.

## Contraintes et limites

Le rendu doit rester sûr et respecter les routes statiques réellement émises par le build
(`dist/index.html`, `dist/editor/index.html`), sans modifier l'éditeur.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
