---
id: "UNIT-SAAS-AUTH-11"
titre: "Exigence de test — reprise du profil Stripe et protection des références fiscales externes"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — reprise du profil Stripe et protection des références fiscales externes

## Contexte

Le compte local est créé à la première connexion vérifiée. Le serveur associe le client Stripe à ce compte.

## Objectifs

Vérifier que la sauvegarde locale résiste à une panne, que la connexion suivante réessaie la synchronisation du nom, de l’adresse et de la TVA et que seuls les identifiants fiscaux créés par l’application peuvent être retirés.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-11: reprise du profil Stripe et protection des références fiscales externes`
- Résultat attendu : reprise du profil Stripe et protection des références fiscales externes — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
