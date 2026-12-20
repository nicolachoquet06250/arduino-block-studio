---
id: "UNIT-SAAS-NAV-07"
titre: "Exigence de test — clic de contenu interne intercepte et clic externe natif"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-20"
---

# Exigence de test — clic de contenu interne intercepte et clic externe natif
n- Fichier de test : [`tests/unit/internalLink.test.ts`](../../tests/unit/internalLink.test.ts)

- Nom / identification : `UNIT-SAAS-NAV-07: navigates client-side for internal content links only`

## Contexte

Demande Nicolas du 2026-12-20 : liens internes uniquement en NuxtLink pour une navigation client sans rechargement complet, liens externes, telechargements et ancres natifs. Le service internalLink centralise cette distinction pour les liens de contenu Markdown.

## Objectifs

- Dans le contenu Markdown rendu en HTML, un clic sur un lien interne est intercepte pour naviguer cote client, tandis qu un clic externe reste natif.
- Garder un comportement previsible pour la home, le dashboard, la documentation, l editeur, l auth, le footer et l aide.

## Description

Dans le contenu Markdown rendu en HTML, un clic sur un lien interne est intercepte pour naviguer cote client, tandis qu un clic externe reste natif.

## Contraintes et limites

- Les clics modifies, les telechargements et les ouvertures en nouvel onglet ne sont pas interceptes.
- La navigation reelle reste assuree par NuxtLink ou navigateTo dans les composants.

## Validation

- Test automatisé : [`tests/unit/internalLink.test.ts`](../../tests/unit/internalLink.test.ts) — cas « UNIT-SAAS-NAV-07: navigates client-side for internal content links only ».
- Commande : `npm run test:unit -- tests/unit/internalLink.test.ts` puis `npm run test:requirements:check`.

## Références

- [`app/services/internalLink.ts`](../../app/services/internalLink.ts)
- [Index des exigences de tests](README.md)
