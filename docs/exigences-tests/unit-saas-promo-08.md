---
id: "UNIT-SAAS-PROMO-08"
titre: "Exigence de test — contrôle du quota Stripe dès la validation du code"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — contrôle du quota Stripe dès la validation du code

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-24).

## Objectifs

Vérifier le comportement suivant lors de la synchronisation avec Stripe — contrôle du quota Stripe dès la validation du code.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/stripePromotion.test.ts`](../../tests/unit/stripePromotion.test.ts)
- Nom / identification : `UNIT-SAAS-PROMO-08: contrôle du quota Stripe dès la validation du code`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Transport HTTP simulé, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:unit.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
