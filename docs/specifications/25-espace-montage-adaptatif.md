---
id: "SPEC-25"
titre: "Espace de montage adaptatif"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Espace de montage adaptatif

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Espace de montage adaptatif.

## Description

Le programme occupe la largeur disponible jusqu’à 860 px. Les instructions imbriquées suivent la largeur du conteneur. Le panneau central défile indépendamment des tiroirs, des commandes de l’éditeur et du reste de la page. Une marge à gauche donne accès aux points d’arrêt sur écran tactile.

## Contraintes et limites

La largeur minimale de 190 px par pièce peut entraîner un défilement interne pour les imbrications profondes. Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-D01, E2E-R01, E2E-R11, E2E-D15.

## Références

- [`app/pages/editor.vue`](../../app/pages/editor.vue)
- [`app/components/WorkspaceCanvas.vue`](../../app/components/WorkspaceCanvas.vue)
- [`app/components/AppHeader.vue`](../../app/components/AppHeader.vue)
