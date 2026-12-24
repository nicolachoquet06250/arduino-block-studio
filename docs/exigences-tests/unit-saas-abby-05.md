---
id: "UNIT-SAAS-ABBY-05"
titre: "Exigence de test — organisation Abby avec numéro de TVA et réutilisation du client"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — organisation Abby avec numéro de TVA et réutilisation du client

## Contexte

Stripe gère les paiements et Abby fournit les documents client.

## Objectifs

Organisation Abby avec numéro de TVA et réutilisation du client.

## Description

- Fichier de test : [`tests/unit/abbyDiscount.test.ts`](../../tests/unit/abbyDiscount.test.ts)
- Nom / identification : `UNIT-SAAS-ABBY-05: organisation Abby avec numéro de TVA et réutilisation du client`
- Résultat attendu : Un ancien contact individuel est remplacé par une organisation avec la TVA normalisée, le nom de facturation et l’adresse du profil. La deuxième facture réutilise cette organisation.

## Contraintes et limites

Stripe et Abby simulés, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
