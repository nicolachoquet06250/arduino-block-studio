---
id: "E2E-SAAS-49"
titre: "Exigence de test — chaque onglet du dashboard est une page distincte, refresh et avant/arrière"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — chaque onglet du dashboard est une page distincte, refresh et avant/arrière

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : chaque onglet du dashboard est une page distincte, refresh et avant/arrière.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-49: chaque onglet du dashboard est une page distincte, refresh et avant/arrière cohérents`
- Chaque lien des dix onglets conserve son URL, son titre et son état actif après rechargement. Sur téléphone, le menu se ferme après sélection et chaque écran tient dans la largeur de la fenêtre. Le scénario vérifie aussi l’historique de navigation et les anciennes URL.
- Les titres des pages Factures et Sécurité de mon compte suivent la maquette. La migration de l’ancienne URL des projets donne accès au bouton de création et à son formulaire.
- Deux saisies différentes du nouveau mot de passe affichent une erreur de confirmation sans modifier le compte.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
