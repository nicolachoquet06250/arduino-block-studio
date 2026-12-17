---
id: "UNIT-SAAS-STRIPE-PRIX-01"
titre: "Exigence de test — ne garde que les prix actifs récurrents mensuels/annuels à montant fixe"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — ne garde que les prix actifs récurrents mensuels/annuels à montant fixe

## Contexte

ADR-0033 : prix Stripe listés depuis l'API et sélectionnés en dropdown en
administration par le propriétaire, priorité base > environnement,
Checkout Stripe au Price ID sélectionné, lien dashboard Stripe.

## Objectifs

ne garde que les prix actifs récurrents mensuels/annuels à montant fixe.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasStripePrices.test.ts`](../../tests/unit/saasStripePrices.test.ts)
- Nom / identification : `ne garde que les prix actifs récurrents mensuels/annuels à montant fixe`
- Résultat attendu : comportement ADR-0033 vérifié par le cas unitaire associé.

## Contraintes et limites

Double Stripe local (mode dev / réponses simulées), aucune donnée réelle,
aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit`).

## Références

[ADR-0033](../adr/0033-prix-stripe-selection-dropdown-admin.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
