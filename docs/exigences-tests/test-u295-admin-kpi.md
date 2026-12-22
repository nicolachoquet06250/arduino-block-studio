---
id: "TEST-U295"
titre: "Exigence de test — COMP-ADMIN2-01 graphiques barres donut donnees reelles"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-ADMIN2-01 graphiques barres donut donnees reelles

## Contexte

La page `app/pages/admin.vue` dessert le menu mobile et la navigation sur ordinateur.

## Objectifs

Pour trois et neuf abonnements, les barres de répartition occupent 25 % et 75 % de la largeur. L’anneau indique douze abonnements. Sur le graphique des douze derniers mois, un avoir de 12 € ramène un mois de 32 € à 20 €. La facture en attente est exclue du mois suivant, qui affiche 40 €.

## Description

- Fichier de test : [`tests/components/adminKpiCharts.test.ts`](../../tests/components/adminKpiCharts.test.ts)
- Nom / identification : `COMP-ADMIN2-01 graphiques barres donut donnees reelles`

Vue Test Utils monte la page avec une session, une route réactive et des réponses locales fournies par `tests/components/adminFixture.ts`.

## Contraintes et limites

Le test utilise jsdom. Les dimensions et le défilement du menu sont à vérifier dans un navigateur.

## Validation

Exécuter `npx vitest run tests/components/adminKpiCharts.test.ts`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
