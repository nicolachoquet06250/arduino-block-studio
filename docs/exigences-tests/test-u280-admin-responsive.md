---
id: "TEST-U280"
titre: "Exigence de test — COMP-ADMIN-02 affiche barre basse mobile quatre sections et burger"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-ADMIN-02 affiche barre basse mobile quatre sections et burger

## Contexte

La page `app/pages/admin.vue` dessert le menu mobile et la navigation sur ordinateur.

## Objectifs

Le propriétaire voit quatre raccourcis vers la vue d’ensemble, les utilisateurs, les paiements et le support. Les raccourcis et le menu commandent le même contenu. Sélectionner l’éditeur des CGV ou appuyer sur Échap referme le menu.

## Description

- Fichier de test : [`tests/components/adminRedesign.test.ts`](../../tests/components/adminRedesign.test.ts)
- Nom / identification : `COMP-ADMIN-02 affiche barre basse mobile quatre sections et burger`

Vue Test Utils monte la page avec une session, une route réactive et des réponses locales fournies par `tests/components/adminFixture.ts`.

## Contraintes et limites

Le test utilise jsdom. Les dimensions et le défilement du menu sont à vérifier dans un navigateur.

## Validation

Exécuter `npx vitest run tests/components/adminRedesign.test.ts`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
