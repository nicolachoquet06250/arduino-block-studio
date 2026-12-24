---
id: "UNIT-SAAS-NAV-01"
titre: "Exigence de test — chaque onglet du dashboard a une URL canonique distincte"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — chaque onglet du dashboard a une URL canonique distincte

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : chaque onglet du dashboard a une URL canonique distincte.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDashboardTabs.test.ts`](../../tests/unit/saasDashboardTabs.test.ts)
- Nom / identification : `UNIT-SAAS-NAV-01: chaque onglet a une URL canonique distincte`
- Résultat attendu : 10 URL /dashboard/<onglet> uniques, aller-retour slug/clé, inconnu en repli Vue d’ensemble.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
