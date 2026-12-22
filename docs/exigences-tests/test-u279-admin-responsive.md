---
id: "TEST-U279"
titre: "Exigence de test — COMP-ADMIN-01 affiche les quatorze sections autorisées et suit les URL"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-ADMIN-01 affiche les quatorze sections autorisées et suit les URL

## Contexte

La page `app/pages/admin.vue` dessert le menu mobile et la navigation sur ordinateur.

## Objectifs

Les quatorze destinations du propriétaire sont accessibles depuis les paramètres de l’URL. Le menu indique la section active et sélectionne la première section permise pour une adresse inconnue. Les formulaires de création de codes promo et de configuration des feature flags s’ouvrent et se referment à la demande. La consultation des détails d’un projet montre sa visibilité en français. Les boutons exposent leur état via `aria-expanded`. Le rôle Support accède aux utilisateurs sans voir les prix ni les pages légales.

## Description

- Fichier de test : [`tests/components/adminRedesign.test.ts`](../../tests/components/adminRedesign.test.ts)
- Nom / identification : `COMP-ADMIN-01 affiche les quatorze sections autorisées et suit les URL`

Vue Test Utils monte la page avec une session, une route réactive et des réponses locales fournies par `tests/components/adminFixture.ts`.

## Contraintes et limites

Le test utilise jsdom. Les dimensions et le défilement du menu sont à vérifier dans un navigateur.

## Validation

Exécuter `npx vitest run tests/components/adminRedesign.test.ts`.

## Références

[SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
