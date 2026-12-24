---
id: "UNIT-SAAS-AUTH-10"
titre: "Exigence de test — création du client Stripe et reprise après indisponibilité"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — création du client Stripe et reprise après indisponibilité

## Contexte

Le compte local est créé à la première connexion vérifiée. Le serveur associe le client Stripe à ce compte.

## Objectifs

Vérifier la persistance de l’identifiant, sa réutilisation et la reprise avec la même clé d’idempotence après une panne. Après un changement de nom, la reprise doit envoyer exactement le même corps de création puis appliquer le nouveau nom au client lié. Une écriture concurrente doit préserver le premier lien.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-10: création du client Stripe et reprise après indisponibilité`
- Résultat attendu : création du client Stripe et reprise après indisponibilité — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
