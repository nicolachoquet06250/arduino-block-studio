---
id: "UNIT-SAAS-PROMO-03"
titre: "Exigence de test — remise calculée et payload Checkout Stripe avec promotion_code validé"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — remise calculée et payload Checkout Stripe avec promotion_code validé

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-18).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasClassSession.test.ts`](../../tests/unit/saasClassSession.test.ts)
- Nom / identification : `UNIT-SAAS-PROMO-03: remise appliquée et Checkout Stripe avec promotion_code validé`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Double Stripe dev local, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:unit.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
