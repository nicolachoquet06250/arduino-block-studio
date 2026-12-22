---
id: "E2E-SAAS-25"
titre: "Exigence de test — essai unique de bout en bout"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — essai unique de bout en bout

## Contexte

L’accueil d’un abonné distingue le plan en cours des offres disponibles. Un compte ne peut consommer l’essai qu’une fois.

## Objectifs

Contrôler la cohérence des cartes et du comparatif, les informations sur le prorata et les changements de plan pendant l’essai.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-25: nav sans Mon espace, plan actuel désactivé, essai non redonné au changement de plan`
- Résultat attendu : Le bouton du plan en cours est désactivé sur les deux pages. Le comparatif confirme les trois projets de Découverte et les projets illimités des offres payantes. La FAQ de l’abonné explique le prorata. Le changement de plan ou de période conserve le même abonnement et la date de fin de l’essai.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
