---
id: "E2E-SAAS-21"
titre: "Exigence de test — propriétaire règle prix TTC et essai, non-propriétaires refusés"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — propriétaire règle prix TTC et essai, non-propriétaires refusés

## Contexte

ADR-0031 : prix TTC et jours d'essai paramétrés par le propriétaire en base,
priorité base > environnement, Checkout Stripe au prix dynamique.

## Objectifs

propriétaire règle prix TTC et essai, non-propriétaires refusés.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-21: propriétaire règle prix TTC et essai, non-propriétaires refusés`
- Résultat attendu : prix et essai reflétés API/home/abonnements/dashboard/Checkout dev, refus 403 finance/support/cliente, audit journalisé, restauration des valeurs initiales.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée réelle,
aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou build + Playwright).

## Références

[ADR-0031](../adr/0031-prix-ttc-essai-proprietaire-base.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
