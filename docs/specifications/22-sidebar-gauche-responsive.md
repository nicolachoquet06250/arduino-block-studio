---
id: "SPEC-22"
titre: "Panneau gauche repliable mobile et tablette"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Panneau gauche repliable mobile et tablette

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Panneau gauche repliable mobile et tablette.

## Description

À 1024 px et moins, la palette native devient un tiroir superposé, fermé au démarrage. Le bouton « Blocs » le déplie et le replie ; le fond masquant et la touche Échap ferment les tiroirs. Le tiroir mesure au plus 358 px et conserve une marge extérieure minimale de 30 px. La navigation précède la liste des blocs et les deux zones défilent séparément. Les icônes des catégories restent à gauche des libellés même lorsqu'ils passent sur deux lignes, sans dépasser de la colonne. Les aperçus utilisent les mêmes couleurs métier que sur ordinateur.

## Contraintes et limites

Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-R02, E2E-R03, E2E-R05, E2E-R06, E2E-R07, E2E-R08.

## Références

- [`app/pages/editor.vue`](../../app/pages/editor.vue)
- [`app/components/BlockPalette.vue`](../../app/components/BlockPalette.vue)
