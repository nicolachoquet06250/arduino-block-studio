---
id: "UNIT-SAAS-07"
titre: "Exigence de test — priceIdFor couvre mensuel et annuel des deux plans payants"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — priceIdFor couvre mensuel et annuel des deux plans payants

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77).

## Objectifs

Valider automatiquement : priceIdFor couvre mensuel et annuel des deux plans payants.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasBilling.test.ts`](../../tests/unit/saasBilling.test.ts)
- Nom / identification : `priceIdFor couvre mensuel et annuel des deux plans payants`
- Résultat attendu : priceIdFor couvre mensuel et annuel des deux plans payants : comportement vérifié en unitaire, sans appel réseau.

## Contraintes et limites

Logique pure uniquement : aucun appel Stripe ou Abby réel dans ce test.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
