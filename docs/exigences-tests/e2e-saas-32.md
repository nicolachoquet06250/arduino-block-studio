---
id: "E2E-SAAS-32"
titre: "Exigence de test — première connexion crée le profil Découverte, reconnexions sans doublon, propriétaire reconnu"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — première connexion crée le profil Découverte, reconnexions sans doublon, propriétaire reconnu

## Contexte

Lot auth SaaS 2026-12-18 (SPEC-74) : création du profil base à la première
connexion Cognito vérifiée côté serveur, idempotence en connexions
simultanées, propriétaire reconnu par email, logs Cognito structurés sans
fuite de secret. Constat staging : inscription rejetée
InvalidParameterException sans aucun log serveur.

## Objectifs

Valider automatiquement : première connexion crée le profil Découverte, reconnexions sans doublon, propriétaire reconnu.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-32: première connexion crée le profil Découverte, reconnexions sans doublon, propriétaire reconnu`
- Résultat attendu : première connexion crée le profil Découverte, reconnexions sans doublon, propriétaire reconnu — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run build puis npx playwright test tests/e2e/saasSmoke.spec.ts --project=desktop-chromium`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
