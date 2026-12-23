---
id: "COMP-TARIFS-06"
titre: "Exigence de test — connecté Maker mensuel, bascule annuelle proposée avec prorata"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — connecté Maker mensuel, bascule annuelle proposée avec prorata

## Contexte

Décision Nicolas 2026-12-18 (ADR-0036) : changement de plan payant à
effet immédiat dans les deux sens avec prorata, sur l'abonnement Stripe
existant, jamais de second abonnement ni de nouvel essai ; mensuel ↔
annuel par le même mécanisme ; même plan + même période refusé.

## Objectifs

connecté Maker mensuel, bascule annuelle proposée avec prorata.

## Description

### Scénario associé

- Fichier de test : [`tests/components/pricingSection.test.ts`](../../tests/components/pricingSection.test.ts)
- Nom / identification : `COMP-TARIFS-06: connecté Maker mensuel, bascule annuelle proposée avec prorata`
- Résultat attendu : en annuel, seules les cartes affichent le montant mensuel équivalent et le total TTC annuel. Le changement de période ouvre la gestion de l’abonnement existant. Revenir au mois rétablit le bouton désactivé du plan actuel.

## Contraintes et limites

Double Stripe (payload pur, simulation dev), aucun appel Stripe réel,
aucune donnée réelle. L'API Stripe réelle reste à valider en mode test
avec les clés de Nicolas.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [ADR-0036](../adr/0036-changement-plan-prorata-immediat.md) · [Index des exigences](README.md)
