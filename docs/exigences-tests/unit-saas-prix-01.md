---
id: "UNIT-SAAS-PRIX-01"
titre: "Exigence de test — refuse support, finance, super admin non-propriétaire et client"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — refuse support, finance, super admin non-propriétaire et client

## Contexte

ADR-0031 : prix TTC et jours d'essai paramétrés par le propriétaire en base,
priorité base > environnement, Checkout Stripe au prix dynamique.

## Objectifs

refuse support, finance, super admin non-propriétaire et client.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasPricing.test.ts`](../../tests/unit/saasPricing.test.ts)
- Nom / identification : `refuse support, finance, super admin non-propriétaire et client`
- Résultat attendu : comportement ADR-0031 vérifié par le cas unitaire associé.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée réelle,
aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[ADR-0031](../adr/0031-prix-ttc-essai-proprietaire-base.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
