---
id: "UNIT-SAAS-13"
titre: "Exigence de test — rejette signature fausse, secret faux et horodatage périmé"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — rejette signature fausse, secret faux et horodatage périmé

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77).

## Objectifs

Valider automatiquement : rejette signature fausse, secret faux et horodatage périmé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasBilling.test.ts`](../../tests/unit/saasBilling.test.ts)
- Nom / identification : `rejette signature fausse, secret faux et horodatage périmé`
- Résultat attendu : rejette signature fausse, secret faux et horodatage périmé : comportement vérifié en unitaire, sans appel réseau.

## Contraintes et limites

Logique pure uniquement : aucun appel Stripe ou Abby réel dans ce test.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
