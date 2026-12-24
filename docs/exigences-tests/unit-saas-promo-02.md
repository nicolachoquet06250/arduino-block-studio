---
id: "UNIT-SAAS-PROMO-02"
titre: "Exigence de test — péremption, annulation, désactivation, épuisement et validation d'entrée"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — péremption, annulation, désactivation, épuisement et validation d'entrée

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-18).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasClassSession.test.ts`](../../tests/unit/saasClassSession.test.ts)
- Nom / identification : `UNIT-SAAS-PROMO-02: péremption, annulation, désactivation et épuisement refusés`
- Résultat attendu : le cas passe, assertions du fichier de test.

## Contraintes et limites

Double Stripe dev local, aucune donnée réelle, aucun appel Stripe réel.

## Validation

npm run test:unit.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
