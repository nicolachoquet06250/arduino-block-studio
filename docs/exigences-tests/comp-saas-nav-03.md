---
id: "COMP-SAAS-NAV-03"
titre: "Exigence de test — onglets dashboard en liens vers leurs pages, URL canonique"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — onglets dashboard en liens vers leurs pages, URL canonique

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : onglets dashboard en liens vers leurs pages, URL canonique.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasDashboardCorrections.test.ts`](../../tests/components/saasDashboardCorrections.test.ts)
- Nom / identification : `COMP-SAAS-NAV-03: onglets dashboard en liens vers leurs pages, URL canonique et suivi avant/arrière`
- Résultat attendu : Sidebar NuxtLink dashboardTabPath, aria-current, canonicalisation replace, page enfant, conteneurs plats sans cartes imbriquées.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
