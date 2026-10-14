---
id: "SPEC-22"
titre: "Panneau gauche repliable mobile et tablette"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Panneau gauche repliable mobile et tablette

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Panneau gauche repliable mobile et tablette.

## Description

À 1024 px et moins, la palette native devient un tiroir superposé, fermé au démarrage. Le bouton « Blocs » le déplie et le replie ; le fond masquant et la touche Échap ferment les tiroirs. Les catégories et couleurs existantes restent identiques.

## Contraintes et limites

Aucune modification des couleurs, des cartes ou de la disposition desktop. Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-R02, E2E-R03, E2E-R05, E2E-R06, E2E-R07, E2E-R08.

## Références

- [`src/App.vue`](../../src/App.vue)
- [`src/components/BlockPalette.vue`](../../src/components/BlockPalette.vue)
