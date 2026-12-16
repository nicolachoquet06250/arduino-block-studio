---
id: "E2E-SAAS-11"
titre: "Exigence de test — super admin paiements et revenus"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — super admin paiements et revenus

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77), doubles en mode développement documenté (NUXT_AUTH_DEV_MODE=true), aucun paiement réel.

## Objectifs

Valider automatiquement : super admin paiements et revenus.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-11: super admin voit paiements et revenus`
- Résultat attendu : super admin paiements et revenus : comportement vérifié, idempotence et refus sans configuration inclus.

## Contraintes et limites

Mode dev uniquement pour les parcours navigateur : doubles Stripe/Abby, base mémoire. Le flux réel exige les clés Stripe test et Abby posées en variables d'environnement.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
