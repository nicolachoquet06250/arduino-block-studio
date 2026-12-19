---
id: "UNIT-SAAS-09"
titre: "Exigence de test — statuts Stripe traduits en statuts internes"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — statuts Stripe traduits en statuts internes

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77).

## Objectifs

Valider automatiquement : statuts Stripe traduits en statuts internes.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasBilling.test.ts`](../../tests/unit/saasBilling.test.ts)
- Nom / identification : `statuts Stripe traduits en statuts internes`
- Résultat attendu : statuts Stripe traduits en statuts internes : comportement vérifié en unitaire, sans appel réseau.

## Contraintes et limites

Logique pure uniquement : aucun appel Stripe ou Abby réel dans ce test.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
