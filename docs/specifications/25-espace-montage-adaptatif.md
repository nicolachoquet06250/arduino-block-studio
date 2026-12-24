---
id: "SPEC-25"
titre: "Espace de montage adaptatif sans refonte"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Espace de montage adaptatif sans refonte

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Espace de montage adaptatif sans refonte.

## Description

Préserver au-delà de 1024 px la structure, les dimensions et les styles d’origine. Sur mobile et tablette, laisser l’espace central occuper la largeur disponible et rendre son contenu accessible sans défilement horizontal global. Garder les familles de couleurs, la structure de bloc et les espacements initiaux.

## Contraintes et limites

Aucune modification des couleurs, des cartes ou de la disposition desktop. Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-D01, E2E-R01, E2E-R11, E2E-D15.

## Références

- [`app/pages/editor.vue`](../../app/pages/editor.vue)
- [`app/components/WorkspaceCanvas.vue`](../../app/components/WorkspaceCanvas.vue)
- [`app/components/AppHeader.vue`](../../app/components/AppHeader.vue)
