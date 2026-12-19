---
id: "UNIT-SAAS-27"
titre: "Exigence de test — reconnaissance propriétaire indépendante du type driver de is_owner"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — reconnaissance propriétaire indépendante du type driver de is_owner

## Contexte

Correction Nicolas 2026-12-17 : il est bien marqué propriétaire dans
« Mon abonnement », mais l'écran ne respectait pas le visuel de référence
(carte quasi vide en état propriétaire) et le plan affiché hors cet écran
pouvait rester Découverte (`/api/auth/session` sans override propriétaire).
Le visuel fait foi : toggle, cartes d'offres, note et lien restent affichés
en état propriétaire, sans bouton payer ni portail Stripe (SPEC-73).

## Objectifs

Valider automatiquement : reconnaissance propriétaire indépendante du type driver de is_owner.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasOwnerPlan.test.ts`](../../tests/unit/saasOwnerPlan.test.ts)
- Nom / identification : `reconnaissance propriétaire indépendante du type driver de is_owner`
- Résultat attendu : reconnaissance propriétaire indépendante du type driver de is_owner — valeurs factices uniquement, magasin mémoire
  de développement ; le cas Découverte + identifiant Stripe a aussi été
  reproduit puis vérifié sur MariaDB local éphémère avec les migrations du
  dépôt (avant : Découverte bloqué ; après : Classe & Pro interne).

## Contraintes et limites

Aucune valeur réelle, aucun appel réseau, aucun Stripe/Abby.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
