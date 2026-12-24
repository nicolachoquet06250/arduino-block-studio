---
id: "UNIT-SAAS-ABBY-01"
titre: "Exigence de test — remise intégrale Abby"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — Remise intégrale Abby

## Contexte

Une réduction couvre le prix intégral de l’abonnement.

## Objectifs

Confirmer la remise depuis Stripe avec une facture à zéro sans nouveau paiement.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-01: remise intégrale sur facture Abby sans paiement ni doublon`
- Résultat attendu : une seule facture à 0 € avec le prix initial et une remise de 100 %, sans rapprochement bancaire.

## Contraintes et limites

Stripe et Abby simulés, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
