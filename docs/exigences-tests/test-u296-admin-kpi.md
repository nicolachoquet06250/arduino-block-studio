---
id: "TEST-U296"
titre: "Exigence de test — COMP-ADMIN2-02 export csv fonctionnel"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-ADMIN2-02 export csv fonctionnel

## Contexte

La page `app/pages/admin.vue` dessert le menu mobile et la navigation sur ordinateur.

## Objectifs

Le bouton d’export déclenche un seul téléchargement nommé kpi-admin.csv. Il crée un fichier CSV local et libère son URL après le clic.

## Description

- Fichier de test : [`tests/components/adminKpiCharts.test.ts`](../../tests/components/adminKpiCharts.test.ts)
- Nom / identification : `COMP-ADMIN2-02 export csv fonctionnel`

Vue Test Utils monte la page avec une session, une route réactive et des réponses locales fournies par `tests/components/adminFixture.ts`.

## Contraintes et limites

Le test utilise jsdom. Les dimensions et le défilement du menu sont à vérifier dans un navigateur.

## Validation

Exécuter `npx vitest run tests/components/adminKpiCharts.test.ts`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
