---
id: "UNIT-SAAS-ABBY-02"
titre: "Exigence de test — seuls les PDF Abby sont accessibles au client"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — seuls les PDF Abby sont accessibles au client

## Contexte

Stripe gère les paiements et Abby fournit les documents client.

## Objectifs

Seuls les pdf abby sont accessibles au client.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-02: seuls les PDF Abby sont accessibles au client`
- Résultat attendu : Les données client excluent les liens externes et les références de factures Stripe. Les redirections et réponses non PDF sont refusées.

## Contraintes et limites

Stripe et Abby simulés, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
