---
id: "COMP-LANDING-08"
titre: "Exigence de test — FAQ prix en accordéon natif exclusif avec marker"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — FAQ prix en accordéon natif exclusif avec marker

## Contexte

Correction demandée par Nicolas le 2026-12-17 sur la section « Questions sur les prix » (home et page abonnements, composant partagé `PricingSection.vue`) : marker à droite aligné avec la question, un seul bloc ouvert à la fois via `<details name="...">`, hauteurs de blocs indépendantes.

## Objectifs

Valider automatiquement : quatre items `<details name="faq-prix">`, question puis marker chevron décoratif à droite dans chaque `<summary>`.

## Description

### Scénario associé

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-08: pricing FAQ is a native exclusive accordion with a right marker`
- Résultat attendu : les quatre questions partagent le même attribut `name` (exclusivité native du navigateur) et chaque summary se termine par le marker `aria-hidden`.

## Contraintes et limites

jsdom ne calcule pas les hauteurs : l'alignement du marker, l'exclusivité réelle et l'indépendance des hauteurs sont prouvés en navigateur par E2E-SAAS-13.

## Validation

Exécuter `npm run test:components` puis les tests du fichier associé.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
