---
id: "UNIT-SAAS-AUTH-12"
titre: "Exigence de test — adresse Stripe structurée et confirmation avant acquittement"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — adresse Stripe structurée et confirmation avant acquittement

## Contexte

Le compte local est créé à la première connexion vérifiée. Le serveur associe le client Stripe à ce compte.

## Objectifs

Vérifier la reprise si Stripe ne confirme pas l’adresse, la transmission du code postal avec zéro initial et du pays ISO, la validation serveur et l’effacement ciblé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-12: adresse Stripe structurée et confirmation avant acquittement`
- Résultat attendu : adresse Stripe structurée et confirmation avant acquittement — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
