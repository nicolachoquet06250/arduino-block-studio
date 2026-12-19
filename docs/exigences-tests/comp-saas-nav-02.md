---
id: "COMP-SAAS-NAV-02"
titre: "Exigence de test — inscription déjà connecté, même redirection que la connexion"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — inscription déjà connecté, même redirection que la connexion

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : inscription déjà connecté, même redirection que la connexion.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasConnexion.test.ts`](../../tests/components/saasConnexion.test.ts)
- Nom / identification : `COMP-SAAS-NAV-02: inscription déjà connecté, même redirection que la connexion`
- Résultat attendu : Session active et ouverture directe : redirection home en replace, pas de formulaire.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
