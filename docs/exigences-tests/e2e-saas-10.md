---
id: "E2E-SAAS-10"
titre: "Exigence de test — webhook Stripe non signé rejeté"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — webhook Stripe non signé rejeté

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77), doubles en mode développement documenté (NUXT_AUTH_DEV_MODE=true), aucun paiement réel.

## Objectifs

Valider automatiquement : webhook Stripe non signé rejeté.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-10: webhook Stripe non signé rejeté`
- Résultat attendu : webhook Stripe non signé rejeté : comportement vérifié, idempotence et refus sans configuration inclus.

## Contraintes et limites

Mode dev uniquement pour les parcours navigateur : doubles Stripe/Abby, base mémoire. Le flux réel exige les clés Stripe test et Abby posées en variables d'environnement.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
