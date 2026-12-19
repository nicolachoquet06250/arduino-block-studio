---
id: "UNIT-SAAS-NAV-03"
titre: "Exigence de test — déjà connecté, destination puis plan puis page précédente puis home"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — déjà connecté, destination puis plan puis page précédente puis home

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : déjà connecté, destination puis plan puis page précédente puis home.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasAuthRedirect.test.ts`](../../tests/unit/saasAuthRedirect.test.ts)
- Nom / identification : `UNIT-SAAS-NAV-03: déjà connecté, destination puis plan puis page précédente puis home`
- Résultat attendu : Priorités de connectedAuthRedirect, externe et pages d’authentification rejetées vers la home.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
