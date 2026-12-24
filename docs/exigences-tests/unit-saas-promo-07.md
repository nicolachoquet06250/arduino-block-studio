---
id: "UNIT-SAAS-PROMO-07"
titre: "Exigence de test — rattrapage paginé des promotions épuisées et conservation en cas de panne"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — rattrapage paginé des promotions épuisées et conservation en cas de panne

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-24).

## Objectifs

Vérifier le comportement suivant lors de la synchronisation avec Stripe — rattrapage paginé des promotions épuisées et conservation en cas de panne.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/stripePromotion.test.ts`](../../tests/unit/stripePromotion.test.ts)
- Nom / identification : `UNIT-SAAS-PROMO-07: rattrapage paginé des promotions épuisées et conservation en cas de panne`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Transport HTTP simulé, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:unit.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
