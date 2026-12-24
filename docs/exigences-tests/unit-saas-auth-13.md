---
id: "UNIT-SAAS-AUTH-13"
titre: "Exigence de test — découpage masqué et résolution des coordonnées françaises"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — découpage masqué et résolution des coordonnées françaises

## Contexte

Le compte local est créé à la première connexion vérifiée. Le serveur associe le client Stripe à ce compte.

## Objectifs

Vérifier le masquage de l’adresse, la résolution du numéro et de la rue seuls via la Géoplateforme, la conservation de la saisie manuelle et le refus de choisir entre plusieurs communes.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-13: découpage masqué et résolution des coordonnées françaises`
- Résultat attendu : découpage masqué et résolution des coordonnées françaises — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
