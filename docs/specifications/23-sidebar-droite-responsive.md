---
id: "SPEC-23"
titre: "Panneau droit repliable mobile et tablette"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Panneau droit repliable mobile et tablette

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Panneau droit repliable mobile et tablette.

## Description

À 1024 px et moins, le panneau simulateur / code devient un tiroir superposé, fermé au démarrage. Les onglets, contrôles et fonctionnalités du panneau ne changent pas. Un seul tiroir peut être ouvert simultanément.

## Contraintes et limites

Aucune modification des couleurs, des cartes ou de la disposition desktop. Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-R02, E2E-R04, E2E-R05, E2E-R06, E2E-R09, E2E-R10.

## Références

- [`src/App.vue`](../../src/App.vue)
- [`src/components/RightSidebar.vue`](../../src/components/RightSidebar.vue)
