---
id: "UNIT-SAAS-SYNC-02"
titre: "Exigence de test — conserver les droits jusqu’à échéance puis revenir à Découverte"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — conserver les droits jusqu’à échéance puis revenir à Découverte

## Contexte

Un client souhaite revenir au plan gratuit.

## Objectifs

Conserver les droits acquis jusqu’à la fin de la période.

## Description

- Fichier de test : [`tests/unit/stripeSubscription.test.ts`](../../tests/unit/stripeSubscription.test.ts)
- Nom / identification : `UNIT-SAAS-SYNC-02: conserver les droits jusqu’à échéance puis revenir à Découverte`
- Résultat attendu : Un abonnement étranger est refusé. Un essai ou un abonnement actif reste valide jusqu’à la date de résiliation. La resynchronisation retrouve le plan gratuit. Les événements tardifs ne réactivent pas un abonnement résilié et ne suppriment pas un nouvel abonnement.

## Contraintes et limites

Stripe simulé, stockage local en mémoire.

## Validation

Exécuter `npm run test:unit`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
