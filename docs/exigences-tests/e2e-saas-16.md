---
id: "E2E-SAAS-16"
titre: "Exigence de test — accès au profil et déconnexion du dashboard"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — accès au profil et déconnexion du dashboard

## Contexte

Dans [DashboardHeader.vue](../../app/components/saas/DashboardHeader.vue), la vignette du compte s’adapte à la largeur de l’écran. Le profil et la déconnexion restent accessibles sur chaque format.

## Objectifs

Contrôler l’identité affichée, la destination de la vignette et la déconnexion depuis le profil de Marie.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-16: vignette display name vers le profil, déconnexion en icône`

1. Connecter Marie avec le plan Maker. Vérifier que la vignette de l’en-tête est accessible sous son nom et pointe vers `/dashboard/profil`.
2. Au-delà de 800 px, vérifier que l’adresse email est visible. Le bouton « Se déconnecter » porte une icône visible et aucun texte apparent.
3. Jusqu’à 800 px inclus, vérifier que la vignette affiche les initiales « MD » et que l’adresse email est masquée.
4. Cliquer sur la vignette. Le titre « Mon profil » apparaît. Se déconnecter depuis l’en-tête ou le menu mobile et vérifier le retour à `/connexion?deconnecte=1` avec le formulaire de connexion.

## Contraintes et limites

Le scénario vise le dashboard client. L’accueil, l’éditeur et l’administration disposent de leurs propres en-têtes.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-16"`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)
