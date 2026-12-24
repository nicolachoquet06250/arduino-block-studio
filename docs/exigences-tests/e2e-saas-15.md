---
id: "E2E-SAAS-15"
titre: "Exigence de test — lien Administration réservé au propriétaire"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — lien Administration réservé au propriétaire

## Contexte

La navigation du dashboard affiche « Administration » selon la valeur de `session.isOwner` renvoyée par `/api/auth/session`.

## Objectifs

Vérifier que le propriétaire peut passer du dashboard à l’administration et revenir à son espace personnel. Contrôler la visibilité du lien pour les autres comptes.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-15: lien Administration réservé au propriétaire uniquement`

1. Connecter le propriétaire avec la double authentification. Suivre « Administration » et vérifier la présence de « SUPER ADMIN ».
2. Dans l’en-tête de l’administration, vérifier l’absence de lien « Mon espace ». Cliquer sur « Nicolas Choquet » pour retrouver « Mon espace client ».
3. Se déconnecter. Le parcours ouvre le menu du dashboard si le bouton apparaît et vérifie le retour à `/connexion?deconnecte=1`.
4. Sans recharger la page, répéter la connexion avec les comptes Maker, support et finance. Chaque dashboard doit être dépourvu de lien « Administration ». Fermer la session avant de passer au compte suivant.

5. Vérifier la concordance du compte Maker avec la session serveur et l’absence de cache HTTP. Vérifier qu’un refus de connexion et un défi MFA en attente invalident la session antérieure.

Le bandeau d’accès restreint identifie l’administration après navigation depuis le dashboard client.

## Contraintes et limites

Ce scénario contrôle la navigation des quatre comptes de démonstration. Le serveur vérifie séparément les droits d’accès à `/admin`.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-15"`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [SPEC-76](../specifications/76-administration-super-admin.md) · [Index des exigences](README.md)
