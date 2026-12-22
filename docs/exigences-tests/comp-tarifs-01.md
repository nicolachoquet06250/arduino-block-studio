---
id: "COMP-TARIFS-01"
titre: "Exigence de test — Tarifs et comparatif des trois offres pour les visiteurs"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — Tarifs et comparatif des trois offres pour les visiteurs

## Contexte

La page d’accueil et la page des abonnements partagent les mêmes offres et reprennent les droits de chaque plan.

## Objectifs

Vérifier les trois cartes, les sept lignes du tableau et l’essai des offres payantes.
Les offres payantes annoncent la facturation à la fin de l’essai. La FAQ rappelle la demande possible de carte par Stripe et l’annulation avant échéance pour éviter la facturation.
Avec le catalogue par défaut, les cartes présentent respectivement huit, sept et sept lignes. Une seule ligne regroupe import et partage quand les droits sont identiques. Les deux droits restent distincts si le catalogue les dissocie.

## Description

### Scénario associé

- Fichier de test : [`tests/components/pricingSection.test.ts`](../../tests/components/pricingSection.test.ts)
- Nom / identification : `COMP-TARIFS-01: déconnecté, essai proposé, comparatif des trois offres, droits réels`
- Résultat attendu : Les titres et les droits reprennent les données du catalogue. Les formats d’import sont identifiés, y compris quand ils sont exclus du plan. La période initiale est mensuelle.

## Contraintes et limites

Mode dev documenté (magasin mémoire, doubles locaux), aucune donnée
réelle, aucun appel Stripe réel.

## Validation

Exécuter les tests du fichier associé et `npm run test:requirements:check`.

## Références

[SPEC-73](../specifications/73-saas-vue-ensemble-plans.md) · [SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
