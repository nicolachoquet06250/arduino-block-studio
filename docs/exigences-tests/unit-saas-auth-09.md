---
id: "UNIT-SAAS-AUTH-09"
titre: "Exigence de test — connexion flux désactivé et inscription mot de passe faible via fetch factice"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — connexion flux désactivé et inscription mot de passe faible via fetch factice

## Contexte

Incident staging 2026-12-18 (SPEC-74) : la connexion échouait sur le flux
`USER_PASSWORD_AUTH` non activé sur le client du pool staging, avec un
message utilisateur trompeur sur la politique mot de passe.

## Objectifs

Valider automatiquement : connexion flux désactivé et inscription mot de passe faible via fetch factice.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-09: connexion flux désactivé et inscription mot de passe faible via fetch factice`
- Résultat attendu : `authLogin` sur la réponse AWS exacte de l'incident produit le message de configuration honnête (jamais la politique mot de passe) et un log `cognito.error` avec opération, statut, code et message AWS sanitisé ; `authRegister` sur `InvalidPasswordException` conserve le message détaillé de politique.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : fetch factice,
secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
