---
id: "UNIT-SAAS-11"
titre: "Exigence de test — délai de reprise croissant et plafonné à 24 h"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — délai de reprise croissant et plafonné à 24 h

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77).

## Objectifs

Valider automatiquement : délai de reprise croissant et plafonné à 24 h.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasBilling.test.ts`](../../tests/unit/saasBilling.test.ts)
- Nom / identification : `délai de reprise croissant et plafonné à 24 h`
- Résultat attendu : délai de reprise croissant et plafonné à 24 h : comportement vérifié en unitaire, sans appel réseau.

## Contraintes et limites

Logique pure uniquement : aucun appel Stripe ou Abby réel dans ce test.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
