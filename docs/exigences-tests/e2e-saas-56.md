---
id: "E2E-SAAS-56"
titre: "Exigence de test — retour à Découverte à échéance depuis la carte gratuite"
type: specification
statut: implémenté
mise_a_jour: 2026-12-24
---

# Exigence de test — retour à Découverte à échéance depuis la carte gratuite

## Contexte

Un client souhaite revenir au plan gratuit.

## Objectifs

Conserver les droits acquis jusqu’à la fin de la période.

## Description

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-56: retour à Découverte à échéance depuis la carte gratuite`
- Résultat attendu : La résiliation exige une confirmation. Le client peut renoncer ou confirmer sans accepter les CGV d’un plan payant. Le plan actuel reste affiché avec sa date de fin après rechargement et aucun renouvellement annoncé.

## Contraintes et limites

Stripe simulé, stockage local en mémoire.

## Validation

Exécuter `npm run test:e2e`.

## Références

[SPEC-77](../specifications/77-abonnements-stripe-facturation-abby.md)
