---
id: "E2E-SAAS-29"
titre: "Exigence de test — codes promo assignés et synchronisation Stripe, feature flags toggle et suppression"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — codes promo assignés et synchronisation Stripe, feature flags toggle et suppression

## Contexte

Codes promo globaux/assignés synchronisés Stripe et feature flags supprimables (demande Nicolas 2026-12-18).

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-29: codes promo assignés et synchronisation Stripe, feature flags toggle et suppression`
- Résultat attendu : le cas passe, assertions du fichier de test.

Ouvrir les formulaires avec « Nouveau code promo » et « Nouveau flag ». Vérifier la clé du flag dans la confirmation avant de valider sa suppression définitive.

## Contraintes et limites

Double Stripe dev local, aucune donnée réelle, aucun appel Stripe réel.

## Validation

Build puis Playwright sur le fichier associé.

## Références

[ADR-0038](../adr/0038-codes-promo-assignes-flags.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
