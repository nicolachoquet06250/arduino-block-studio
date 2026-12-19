---
id: "UNIT-SAAS-CHANGE-12"
titre: "Exigence de test — facture Abby seulement sur encaissement positif, jamais sur crédit de prorata"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — facture Abby seulement sur encaissement positif, jamais sur crédit de prorata

## Contexte

Décision Nicolas 2026-12-18 (ADR-0036) : changement de plan payant à
effet immédiat dans les deux sens avec prorata, sur l'abonnement Stripe
existant, jamais de second abonnement ni de nouvel essai ; mensuel ↔
annuel par le même mécanisme ; même plan + même période refusé.

## Objectifs

facture Abby seulement sur encaissement positif, jamais sur crédit de prorata.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasPlanChange.test.ts`](../../tests/unit/saasPlanChange.test.ts)
- Nom / identification : `UNIT-SAAS-CHANGE-12: facture Abby seulement sur encaissement positif, jamais sur crédit de prorata`
- Résultat attendu : comportement vérifié par le cas associé.

## Contraintes et limites

Double Stripe (payload pur, simulation dev), aucun appel Stripe réel,
aucune donnée réelle. L'API Stripe réelle reste à valider en mode test
avec les clés de Nicolas.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [ADR-0036](../adr/0036-changement-plan-prorata-immediat.md) · [Index des exigences](README.md)
