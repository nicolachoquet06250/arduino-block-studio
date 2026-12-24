---
id: "UNIT-SAAS-PROMO-06"
titre: "Exigence de test — utilisation dès l’essai et rejeu du paiement sans double comptage"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — utilisation dès l’essai et rejeu du paiement sans double comptage

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-24).

## Objectifs

Vérifier le comportement suivant lors de la synchronisation avec Stripe — utilisation dès l’essai et rejeu du paiement sans double comptage.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/stripePromotion.test.ts`](../../tests/unit/stripePromotion.test.ts)
- Nom / identification : `UNIT-SAAS-PROMO-06: utilisation dès l’essai et rejeu du paiement sans double comptage`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Transport HTTP simulé, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:unit.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
