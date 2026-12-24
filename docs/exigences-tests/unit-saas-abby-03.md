---
id: "UNIT-SAAS-ABBY-03"
titre: "Exigence de test — portail client sans historique Stripe ni repli sur le portail par défaut"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — portail client sans historique Stripe ni repli sur le portail par défaut

## Contexte

Stripe gère les paiements et Abby fournit les documents client.

## Objectifs

Portail client sans historique stripe ni repli sur le portail par défaut.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-03: portail client sans historique Stripe ni repli sur le portail par défaut`
- Résultat attendu : Seule une configuration de portail sans historique peut ouvrir une session.

## Contraintes et limites

Stripe et Abby simulés, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
