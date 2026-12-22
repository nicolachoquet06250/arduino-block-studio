---
id: "E2E-SAAS-12"
titre: "Exigence de test — home tarifs et page abonnements"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — home tarifs et page abonnements

## Contexte

Lot 3 SaaS : Stripe Billing mode test et facturation légale Abby (SPEC-77), doubles en mode développement documenté (NUXT_AUTH_DEV_MODE=true), aucun paiement réel.

## Objectifs

Valider automatiquement : home tarifs et page abonnements.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-12: home tarifs et page abonnements, plan présélectionné`
- Résultat attendu : le choix annuel met à jour le prix affiché. La page des abonnements porte un titre principal et la souscription redirige vers l’inscription avec le plan Maker.

Sur téléphone, ouvrir le menu avant de suivre le lien Tarifs. Vérifier la route `/abonnements` avant la présélection du plan.

## Contraintes et limites

Mode dev uniquement pour les parcours navigateur : doubles Stripe/Abby, base mémoire. Le flux réel exige les clés Stripe test et Abby posées en variables d'environnement.

## Validation

Exécuter `npm run build` puis les tests du fichier associé.

## Références

[`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
