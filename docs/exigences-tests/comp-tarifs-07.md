---
id: "COMP-TARIFS-07"
titre: "Exigence de test — FAQ changement de plan immédiat avec prorata sans second abonnement"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — FAQ changement de plan immédiat avec prorata sans second abonnement

## Contexte

Décision Nicolas 2026-12-18 (ADR-0036) : changement de plan payant à
effet immédiat dans les deux sens avec prorata, sur l'abonnement Stripe
existant, jamais de second abonnement ni de nouvel essai ; mensuel ↔
annuel par le même mécanisme ; même plan + même période refusé.

## Objectifs

FAQ changement de plan immédiat avec prorata sans second abonnement.

## Description

### Scénario associé

- Fichier de test : [`tests/components/pricingSection.test.ts`](../../tests/components/pricingSection.test.ts)
- Nom / identification : `COMP-TARIFS-07: FAQ changement de plan immédiat avec prorata sans second abonnement`
- La première réponse de la FAQ explique l’annulation et les changements de plan ou de période. Elle mentionne le maintien du même abonnement et le prorata par débit immédiat ou avoir sur facture.

## Contraintes et limites

Double Stripe (payload pur, simulation dev), aucun appel Stripe réel,
aucune donnée réelle. L'API Stripe réelle reste à valider en mode test
avec les clés de Nicolas.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [ADR-0036](../adr/0036-changement-plan-prorata-immediat.md) · [Index des exigences](README.md)
