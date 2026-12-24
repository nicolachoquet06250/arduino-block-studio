---
id: "UNIT-SAAS-PROMO-05"
titre: "Exigence de test — création Stripe d’un code assigné ou global avec promotion imbriquée"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — création Stripe d’un code assigné ou global avec promotion imbriquée

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-18).

## Objectifs

Vérifier le formulaire envoyé à Stripe pour une remise de 100 % assignée à usage unique et un montant fixe global avec expiration. Le coupon figure uniquement dans `promotion[coupon]`.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/stripePromotion.test.ts`](../../tests/unit/stripePromotion.test.ts)
- Nom / identification : `UNIT-SAAS-PROMO-05: création Stripe d’un code assigné ou global avec promotion imbriquée`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Transport HTTP simulé, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:unit.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
