---
id: "UNIT-SAAS-SYNC-01"
titre: "Exigence de test — restaurer un essai annuel Stripe"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — Reprise d’un essai annuel Stripe

## Contexte

Un webhook manquant laisse le compte en Découverte.

## Objectifs

Confirmer les droits depuis Stripe sans nouveau paiement ni facture à zéro.

## Description

- Fichier de test : [`tests/unit/stripeSubscription.test.ts`](../../tests/unit/stripeSubscription.test.ts)
- Nom / identification : `UNIT-SAAS-SYNC-01: restaurer un essai annuel Stripe sans double abonnement ni facture à zéro`
- Résultat attendu : les sessions étrangères ou incomplètes sont refusées. Le retour et la reprise manuelle donnent le même abonnement et consomment l’essai.

## Contraintes et limites

Stripe simulé, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
