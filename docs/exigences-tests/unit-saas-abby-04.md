---
id: "UNIT-SAAS-ABBY-04"
titre: "Exigence de test — sous-total, remise partielle et total payé transmis à Abby"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — sous-total, remise partielle et total payé transmis à Abby

## Contexte

Stripe gère les paiements et Abby fournit les documents client.

## Objectifs

Sous-total, remise partielle et total payé transmis à abby.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-04: sous-total, remise partielle et total payé transmis à Abby`
- Résultat attendu : Le prix de 18 € et la réduction de 20 % donnent 14,40 € à rapprocher. Sans Abby la facture attend une reprise.

## Contraintes et limites

Stripe et Abby simulés, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
