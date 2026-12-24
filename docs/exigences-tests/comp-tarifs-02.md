---
id: "COMP-TARIFS-02"
titre: "Exigence de test — Maker essai consommé plan actuel"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — Maker essai consommé plan actuel

## Contexte

La page d’accueil affiche le nom du compte connecté et désactive le
bouton du plan en cours. L’essai gratuit reste unique par compte.
Les cartes et le tableau comparatif reprennent les mêmes droits.

## Objectifs

Maker essai consommé plan actuel.

## Description

### Scénario associé

- Fichier de test : [`tests/components/pricingSection.test.ts`](../../tests/components/pricingSection.test.ts)
- Nom / identification : `COMP-TARIFS-02: connecté Maker essai consommé, plan actuel désactivé, essai non promis`
- Résultat attendu : comportement vérifié par le cas associé.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
