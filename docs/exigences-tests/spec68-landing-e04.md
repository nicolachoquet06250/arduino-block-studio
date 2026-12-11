---
id: "SPEC68-LANDING-E04"
titre: "Exigence de test — landing page: wiring call to action opens the editor with wiring mode preselected"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: wiring call to action opens the editor with wiring mode preselected

## Contexte

Le bouton « Essayer l'éditeur de câblage » de la section câblage de la
landing page doit ouvrir l'éditeur directement en mode câblage.

## Objectifs

Valider automatiquement : the wiring call to action opens the editor with
wiring mode preselected.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-04: the wiring call to action opens the editor with wiring mode preselected`
- Résultat attendu : un clic sur « Essayer l'éditeur de câblage » navigue vers `/editor/?mode=wiring`, le commutateur `#editor-mode-switch` est coché et la vue `#wiring-editor` est visible sans clic supplémentaire ; une arrivée sur `/editor/` sans paramètre ouvre le mode Blocs (commutateur décoché, vue câblage masquée).

## Contraintes et limites

Le rendu doit rester sûr et respecter les routes statiques réellement émises par le build
(`dist/index.html`, `dist/editor/index.html`), sans modifier l'éditeur au-delà
de la lecture du paramètre `mode`.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
