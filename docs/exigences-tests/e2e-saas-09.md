---
id: "E2E-SAAS-09"
titre: "Exigence de test — upgrade Maker simulé puis facture Abby visible"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — upgrade Maker simulé puis facture Abby visible

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77), doubles en mode développement documenté (NUXT_AUTH_DEV_MODE=true), aucun paiement réel.

## Objectifs

Valider automatiquement : upgrade Maker simulé puis facture Abby visible.

## Description

Vérifier également le refus de confirmation, la relance et le message d’essai sans encaissement.

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-09: upgrade Maker simulé puis facture Abby visible`
- Après le paiement simulé, vérifier le plan Maker, ouvrir `/dashboard/factures` et attendre le titre « Mes factures ». La même ligne de facture numérotée doit afficher le tarif de 9,00 €, la remise d’essai de 100 %, le net de 0,00 € et le lien PDF Abby.

## Contraintes et limites

Mode dev uniquement pour les parcours navigateur : doubles Stripe/Abby, base mémoire. Le flux réel exige les clés Stripe test et Abby posées en variables d'environnement.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
