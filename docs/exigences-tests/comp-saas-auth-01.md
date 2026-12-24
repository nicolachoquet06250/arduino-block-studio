---
id: "COMP-SAAS-AUTH-01"
titre: "Exigence de test — connexion réussie vers le dashboard, erreur affinée affichée"
type: specification
statut: implémenté
mise_a_jour: 2026-12-18
---

# Exigence de test — connexion réussie vers le dashboard, erreur affinée affichée

## Contexte

Lot auth SaaS 2026-12-18 (SPEC-74) : création du profil base à la première
connexion Cognito vérifiée côté serveur, idempotence en connexions
simultanées, propriétaire reconnu par email, logs Cognito structurés sans
fuite de secret. Constat staging : inscription rejetée
InvalidParameterException sans aucun log serveur.

## Objectifs

Vérifier que chaque tentative vide le cache `dashboard-initial` et que seule une connexion réussie redirige vers le tableau de bord. En cas de refus, vérifier le message affiché.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasConnexion.test.ts`](../../tests/components/saasConnexion.test.ts)
- Nom / identification : `COMP-SAAS-AUTH-01: connexion réussie vers le dashboard, erreur affinée affichée`
- Résultat attendu : connexion réussie vers le dashboard, erreur affinée affichée — comportement vérifié sur doubles dev/factices uniquement.

## Contraintes et limites

Aucune valeur réelle, aucun appel Cognito/MySQL réel : mode dev documenté
ou fetch factice, secrets factices uniquement.

## Validation

Exécuter `npm run test:components`.

## Références

[`SPEC-74`](../specifications/74-comptes-cognito-mfa.md) · [Index des exigences](README.md)
