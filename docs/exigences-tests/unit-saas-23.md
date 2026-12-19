---
id: "UNIT-SAAS-23"
titre: "Exigence de test — propriétaire déjà en Découverte en base bascule en Classe & Pro interne à la connexion suivante"
type: specification
statut: implémenté
mise_a_jour: 2026-12-17
---

# Exigence de test — propriétaire déjà en Découverte en base bascule en Classe & Pro interne à la connexion suivante

## Contexte

Constat Nicolas 2026-12-17 : détecté en Découverte alors que super admin.
Reconnaissance propriétaire robuste : email normalisé (trim + casse) des
deux côtés et statut propriétaire déjà en base (`super_admins.is_owner`)
consulté pour le plan ; bascule de l'abonnement Découverte existant sans
écraser un abonnement Stripe réel (SPEC-73).

## Objectifs

Valider automatiquement : propriétaire déjà en Découverte en base bascule en Classe & Pro interne à la connexion suivante.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasOwnerPlan.test.ts`](../../tests/unit/saasOwnerPlan.test.ts)
- Nom / identification : `propriétaire déjà en Découverte en base : bascule en Classe & Pro interne à la connexion suivante`
- Résultat attendu : propriétaire déjà en Découverte en base bascule en Classe & Pro interne à la connexion suivante — comportement vérifié en unitaire sur le magasin
  mémoire de développement, valeurs factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel réseau, aucun Stripe/Abby.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
