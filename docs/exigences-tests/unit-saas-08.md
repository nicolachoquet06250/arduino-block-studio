---
id: "UNIT-SAAS-08"
titre: "Exigence de test — planFromPriceId inverse le mapping et rejette l’inconnu"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — planFromPriceId inverse le mapping et rejette l’inconnu

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77).

## Objectifs

Valider automatiquement : planFromPriceId inverse le mapping et rejette l’inconnu.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasBilling.test.ts`](../../tests/unit/saasBilling.test.ts)
- Nom / identification : `planFromPriceId inverse le mapping et rejette l’inconnu`
- Résultat attendu : planFromPriceId inverse le mapping et rejette l’inconnu : comportement vérifié en unitaire, sans appel réseau.

## Contraintes et limites

Logique pure uniquement : aucun appel Stripe ou Abby réel dans ce test.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
