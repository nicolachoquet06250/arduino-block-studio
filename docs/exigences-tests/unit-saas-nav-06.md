---
id: "UNIT-SAAS-NAV-06"
titre: "Exigence de test — liens externes ancres protocoles et API rejetes par isInternalHref"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-20"
---

# Exigence de test — liens externes ancres protocoles et API rejetes par isInternalHref
n- Fichier de test : [`tests/unit/internalLink.test.ts`](../../tests/unit/internalLink.test.ts)

- Nom / identification : `UNIT-SAAS-NAV-06: rejects external, anchor, protocol and api links`

## Contexte

Demande Nicolas du 2026-12-20 : liens internes uniquement en NuxtLink pour une navigation client sans rechargement complet, liens externes, telechargements et ancres natifs. Le service internalLink centralise cette distinction pour les liens de contenu Markdown.

## Objectifs

- Les URL externes ou protocol-relative, les ancres pures, mailto, tel et les routes API restent des liens natifs et ne doivent pas etre convertis en navigation client.
- Garder un comportement previsible pour la home, le dashboard, la documentation, l editeur, l auth, le footer et l aide.

## Description

Les URL externes ou protocol-relative, les ancres pures, mailto, tel et les routes API restent des liens natifs et ne doivent pas etre convertis en navigation client.

## Contraintes et limites

- Les clics modifies, les telechargements et les ouvertures en nouvel onglet ne sont pas interceptes.
- La navigation reelle reste assuree par NuxtLink ou navigateTo dans les composants.

## Validation

- Test automatisé : [`tests/unit/internalLink.test.ts`](../../tests/unit/internalLink.test.ts) — cas « UNIT-SAAS-NAV-06: rejects external, anchor, protocol and api links ».
- Commande : `npm run test:unit -- tests/unit/internalLink.test.ts` puis `npm run test:requirements:check`.

## Références

- [`app/services/internalLink.ts`](../../app/services/internalLink.ts)
- [Index des exigences de tests](README.md)
