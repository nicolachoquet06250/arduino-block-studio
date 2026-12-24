---
id: "E2E-SAAS-49"
titre: "Exigence de test — navigation, thèmes et dimensions du dashboard"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# Exigence de test — navigation, thèmes et dimensions du dashboard

## Contexte

Chaque onglet dispose d’une URL. Les dix onglets du propriétaire incluent les projets par classe. Le choix d’une offre utilise des paramètres de l’onglet « Mon abonnement ».

## Objectifs

Contrôler la navigation, la conservation de la page au rechargement et le rendu sans débordement horizontal sur ordinateur, tablette et mobile.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-49: chaque onglet du dashboard est une page distincte, refresh et avant/arrière cohérents`

1. Connecter le propriétaire avec la double authentification. Depuis `/dashboard/vue-ensemble`, parcourir les dix onglets. Pour chacun, contrôler le lien, l’URL de destination, le titre visible et `aria-current="page"`. Recharger et contrôler de nouveau la page active. Sur mobile, l’onglet doit rester visible. Le menu ouvert donne le focus à l’onglet actif, Échap le rend au bouton d’ouverture. Le propriétaire ne peut pas désactiver la double authentification.
2. Sur chaque page, simuler le thème système sombre puis clair. Le fond du dashboard doit passer de `#0a0f1e` à `#f6f8fb`. Après chargement des polices, la largeur du document ne doit pas dépasser celle de la fenêtre.
3. Depuis l’aide, revenir aux préférences puis à la sécurité dans l’historique du navigateur. Avancer de nouveau jusqu’aux préférences.
4. Ouvrir `/dashboard?onglet=projets`, vérifier la migration vers `/dashboard/projets` et cliquer sur « + Nouveau projet » pour afficher le champ du nom. L’ancienne URL d’abonnement conserve `plan=maker&periode=annuel` après migration. La racine du dashboard et un onglet inconnu ramènent à la vue d’ensemble.
5. Déconnecter le propriétaire. Avec le compte Maker, ouvrir `/dashboard/abonnement?plan=classe_pro&periode=annuel`. Vérifier que « Résumé de la commande » apparaît sans le champ « Rechercher un réglage ». Le bouton radio « Classe & Pro » doit être coché et le bouton « Annuel » doit porter `aria-pressed="true"`. Répéter les contrôles du fond et de la largeur dans les deux thèmes.

## Contraintes et limites

Le contrôle de la largeur porte sur le document. La barre de navigation mobile peut défiler horizontalement dans son propre espace. Le scénario de choix d’offre ne valide aucun paiement.

## Validation

Après `npm run build`, exécuter `npx playwright test tests/e2e/saasSmoke.spec.ts -g "E2E-SAAS-49"`.

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) · [Index des exigences](README.md)
