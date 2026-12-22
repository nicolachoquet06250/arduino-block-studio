---
id: "E2E-SAAS-25"
titre: "Exigence de test — essai unique de bout en bout"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — essai unique de bout en bout

## Contexte

Le compte connecté voit sa formule actuelle dans les tarifs de l’accueil et sur la page des abonnements. Le comparatif détaillé récapitule les fonctionnalités de chaque formule.

## Objectifs

Vérifier qu’un changement de formule ou de période de facturation conserve la date de fin de l’essai déjà engagé.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-25: nav sans Mon espace, plan actuel désactivé, essai non redonné au changement de plan`
- Le plan actuel est désactivé sur les deux pages de tarifs. Le passage à Classe & Pro puis à la facturation annuelle conserve l’abonnement et la même échéance d’essai, sans nouvelle période gratuite.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
