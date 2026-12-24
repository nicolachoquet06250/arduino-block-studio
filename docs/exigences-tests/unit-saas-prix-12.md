---
id: "UNIT-SAAS-PRIX-12"
titre: "Exigence de test — prix de plan modifié puis relu dans pricing"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — prix de plan modifié puis relu dans pricing

## Contexte

ADR-0031 : prix TTC et jours d'essai paramétrés par le propriétaire en base,
priorité base > environnement, Checkout Stripe au prix dynamique.

## Objectifs

prix de plan modifié puis relu dans pricing.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasPricing.test.ts`](../../tests/unit/saasPricing.test.ts)
- Nom / identification : `prix de plan modifié puis relu dans pricing`
- Résultat attendu : comportement ADR-0031 vérifié par le cas unitaire associé.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée réelle,
aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[ADR-0031](../adr/0031-prix-ttc-essai-proprietaire-base.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
