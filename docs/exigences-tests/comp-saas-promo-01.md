---
id: "COMP-SAAS-PROMO-01"
titre: "Exigence de test — panneau codes promo : assignation, péremption, état Stripe, désactivation et annulation"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — panneau codes promo : assignation, péremption, état Stripe, désactivation et annulation

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-18).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasClassSession.test.ts`](../../tests/components/saasClassSession.test.ts)
- Nom / identification : `COMP-SAAS-PROMO-01: code assigné, péremption et état Stripe affichés, annulation émise`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Double Stripe dev local, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:components.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
