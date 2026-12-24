---
id: "COMP-TARIFS-01"
titre: "Exigence de test — déconnecté, essai proposé et droits réels dans les cartes et le comparatif"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — déconnecté, essai proposé et droits réels dans les cartes et le comparatif

## Contexte

Les cartes et le tableau de la maquette publique reprennent les droits, les
plafonds et les tarifs de la même réponse de l’API de tarification.

## Objectifs

Vérifier que les deux présentations restent cohérentes après modification
des réglages du propriétaire et qu’un essai désactivé disparaît des offres.

## Description

### Scénario associé

- Fichier de test : [`tests/components/pricingSection.test.ts`](../../tests/components/pricingSection.test.ts)
- Nom / identification : `COMP-TARIFS-01: déconnecté, essai proposé et droits réels dans les cartes et le comparatif`
- Résultat attendu : les plafonds, droits de partage et montants suivent les réglages. Une remise différente selon les plans n’est pas annoncée comme commune.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
