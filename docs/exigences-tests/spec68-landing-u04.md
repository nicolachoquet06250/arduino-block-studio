---
id: "SPEC68-LANDING-U04"
titre: "Exigence de test — vr editor url: defaults to /editor/ next to the VR base"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — vr editor url: defaults to /editor/ next to the VR base

## Contexte

Revue Codex de la PR #106 : le bouton « Éditeur 2D complet » du panneau VR
résolvait `../` depuis la base VR, ce qui pointe sur la landing page en
racine depuis le déménagement de l'éditeur sur `/editor/` (SPEC-68). La
cible par défaut doit être `/editor/` à côté de la base VR.

## Objectifs

Valider automatiquement : vr editor url: defaults to /editor/ next to the VR base.

## Description

### Exigence et résultat attendu

La résolution d'URL de l'éditeur (`vr/src/editorUrl.ts`) est vérifiée
automatiquement : sans configuration, `/arduino-block-studio/vr/` mène à
`/arduino-block-studio/editor/` et `/vr/` à `/editor/` en local.

### Réalisation automatisée

- Fichier de test : [`tests/unit/vrEditorUrl.test.ts`](../../tests/unit/vrEditorUrl.test.ts)
- Nom / identification : `vr editor url: defaults to /editor/ next to the VR base`
- Identifiant : `SPEC68-LANDING-U04`
- Niveau : Vitest unitaire

## Contraintes et limites

La résolution reste une fonction pure sans accès au DOM ; `vr/src/main.ts`
lui passe la base Vite, l'URL de la page et `VITE_EDITOR_URL`.

## Validation

Exécuter `npx vitest run tests/unit/vrEditorUrl.test.ts` : le cas doit passer.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
