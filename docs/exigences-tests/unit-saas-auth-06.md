---
id: "UNIT-SAAS-AUTH-06"
titre: "Exigence de test — panne réseau Cognito journalisée et message indisponible"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — panne réseau Cognito journalisée et message indisponible

## Contexte

Lot auth SaaS 2026-12-18 (SPEC-74) : création du profil base à la première
connexion Cognito vérifiée côté serveur, idempotence en connexions
simultanées, propriétaire reconnu par email, logs Cognito structurés sans
fuite de secret. Constat staging : inscription rejetée
InvalidParameterException sans aucun log serveur.

## Objectifs

Valider automatiquement : panne réseau Cognito journalisée et message indisponible.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthProvisioning.test.ts`](../../tests/unit/saasAuthProvisioning.test.ts)
- Nom / identification : `UNIT-SAAS-AUTH-06: panne réseau Cognito journalisée et message indisponible`
- Résultat attendu : panne réseau Cognito journalisée et message indisponible — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run test:unit`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
