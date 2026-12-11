---
id: "SPEC68-LANDING-U05"
titre: "Exigence de test — vr editor url: VITE_EDITOR_URL wins when configured"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — vr editor url: VITE_EDITOR_URL wins when configured

## Contexte

Revue Codex de la PR #106 : le bouton « Éditeur 2D complet » du panneau VR
doit viser `/editor/` par défaut (SPEC-68), tout en gardant la possibilité
de fournir une URL explicite via `VITE_EDITOR_URL` pour les déploiements
sur hôte personnalisé.

## Objectifs

Valider automatiquement : vr editor url: VITE_EDITOR_URL wins when configured.

## Description

### Exigence et résultat attendu

La résolution d'URL de l'éditeur (`vr/src/editorUrl.ts`) est vérifiée
automatiquement : avec `VITE_EDITOR_URL` définie, l'URL configurée est
utilisée telle quelle, sans résolution relative à la base VR.

### Réalisation automatisée

- Fichier de test : [`tests/unit/vrEditorUrl.test.ts`](../../tests/unit/vrEditorUrl.test.ts)
- Nom / identification : `vr editor url: VITE_EDITOR_URL wins when configured`
- Identifiant : `SPEC68-LANDING-U05`
- Niveau : Vitest unitaire

## Contraintes et limites

La résolution reste une fonction pure sans accès au DOM ; `vr/src/main.ts`
lui passe la base Vite, l'URL de la page et `VITE_EDITOR_URL`.

## Validation

Exécuter `npx vitest run tests/unit/vrEditorUrl.test.ts` : le cas doit passer.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
