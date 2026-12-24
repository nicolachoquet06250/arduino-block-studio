---
id: "UNIT-SAAS-30"
titre: "Exigence de test — nom facturé prioritaire pour Abby et Stripe, repli nom affiché"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — nom facturé prioritaire pour Abby et Stripe, repli nom affiché

## Contexte

Demande Nicolas 2026-12-17 : champ « Nom facturé » dans Mon profil, champs
groupés en sections (Identité, Facturation, Adresse). La colonne
`billing_name` existait déjà (migration 0000) et l'API profil acceptait déjà
`billingName` : aucune migration, branchement UI et sauvegarde. Le nom
facturé sert au contact Abby et au customer Stripe, avec repli sur le nom
d'affichage puis l'email (SPEC-75/77).

## Objectifs

Valider automatiquement : nom facturé prioritaire, sinon nom affiché, sinon email.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasBilling.test.ts`](../../tests/unit/saasBilling.test.ts)
- Nom / identification : `nom facturé prioritaire, sinon nom affiché, sinon email`
- Résultat attendu : `billingDisplayName` applique la priorité facturé >
  affiché > email, espaces ignorés. La persistance du champ et les sections
  du profil sont aussi assertées en e2e (E2E-SAAS-11).

## Contraintes et limites

Aucune valeur réelle, aucun appel réseau, aucun Stripe/Abby.

## Validation

Exécuter `npm run test:unit` puis `npm run test:e2e`.

## Références

[`SPEC-75`](../specifications/75-dashboard-client.md) · [`SPEC-77`](../specifications/77-abonnements-stripe-facturation-abby.md) · [Index des exigences](README.md)
