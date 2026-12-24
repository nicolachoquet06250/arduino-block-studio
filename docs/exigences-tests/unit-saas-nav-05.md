---
id: "UNIT-SAAS-NAV-05"
titre: "Exigence de test — routes internes acceptees par isInternalHref"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-20"
---

# Exigence de test — routes internes acceptees par isInternalHref
n- Fichier de test : [`tests/unit/internalLink.test.ts`](../../tests/unit/internalLink.test.ts)

- Nom / identification : `UNIT-SAAS-NAV-05: accepts internal routes`

## Contexte

Demande Nicolas du 2026-12-20 : liens internes uniquement en NuxtLink pour une navigation client sans rechargement complet, liens externes, telechargements et ancres natifs. Le service internalLink centralise cette distinction pour les liens de contenu Markdown.

## Objectifs

- Une route commencant par un slash simple, avec ou sans ancre de section, est un lien interne a ouvrir en navigation client sans rechargement complet.
- Garder un comportement previsible pour la home, le dashboard, la documentation, l editeur, l auth, le footer et l aide.

## Description

Une route commencant par un slash simple, avec ou sans ancre de section, est un lien interne a ouvrir en navigation client sans rechargement complet.

## Contraintes et limites

- Les clics modifies, les telechargements et les ouvertures en nouvel onglet ne sont pas interceptes.
- La navigation reelle reste assuree par NuxtLink ou navigateTo dans les composants.

## Validation

- Test automatisé : [`tests/unit/internalLink.test.ts`](../../tests/unit/internalLink.test.ts) — cas « UNIT-SAAS-NAV-05: accepts internal routes ».
- Commande : `npm run test:unit -- tests/unit/internalLink.test.ts` puis `npm run test:requirements:check`.

## Références

- [`app/services/internalLink.ts`](../../app/services/internalLink.ts)
- [Index des exigences de tests](README.md)
