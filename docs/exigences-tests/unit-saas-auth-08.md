---
id: "UNIT-SAAS-AUTH-08"
titre: "Exigence de test — flux non activé et erreurs de configuration jamais présentés comme un mot de passe invalide"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — flux non activé et erreurs de configuration jamais présentés comme un mot de passe invalide

## Contexte

Incident staging 2026-12-18 (SPEC-74) : connexion rejetée par Cognito avec
`InvalidParameterException` et le message AWS « USER_PASSWORD_AUTH flow not
enabled for this client », affiché à tort comme un mot de passe invalide
parce que le message AWS contient le mot « password ». La cause est la
configuration du client d'application du pool staging, pas le mot de passe.

## Objectifs

Valider automatiquement : flux non activé et erreurs de configuration jamais présentés comme un mot de passe invalide.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-08: flux non activé et erreurs de configuration jamais présentés comme un mot de passe invalide`
- Résultat attendu : le cas exact staging sur `InitiateAuth`, les flux refresh/SRP non activés, client inconnu, secret hash refusé et inscription interdite produisent le message de configuration honnête sans détail sensible ; la politique mot de passe n'est renvoyée que pour `InvalidPasswordException` ou un message AWS de politique sur inscription, réinitialisation ou changement de mot de passe.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mapping pur sur
messages AWS factices ou publics, secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
