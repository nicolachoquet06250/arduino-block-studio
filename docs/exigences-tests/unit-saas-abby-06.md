---
id: "UNIT-SAAS-ABBY-06"
titre: "Exigence de test — reprise concurrente d’une facture en attente sans deuxième émission"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — reprise concurrente d’une facture en attente sans deuxième émission

## Contexte

Stripe gère les paiements et Abby fournit les documents client.

## Objectifs

Reprise concurrente d’une facture en attente sans deuxième émission.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-06: reprise concurrente d’une facture en attente sans deuxième émission`
- Résultat attendu : Deux livraisons simultanées reprennent une ligne en attente et émettent une seule facture. Un nouveau rejeu ne déclenche aucun appel supplémentaire.

## Contraintes et limites

Stripe et Abby simulés, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
