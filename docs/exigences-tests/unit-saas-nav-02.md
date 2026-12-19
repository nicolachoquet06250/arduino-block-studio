---
id: "UNIT-SAAS-NAV-02"
titre: "Exigence de test — anciennes URL ?onglet= migrées sans perdre paramètres ni ancre"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — anciennes URL ?onglet= migrées sans perdre paramètres ni ancre

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : anciennes URL ?onglet= migrées sans perdre paramètres ni ancre.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasDashboardTabs.test.ts`](../../tests/unit/saasDashboardTabs.test.ts)
- Nom / identification : `UNIT-SAAS-NAV-02: anciennes URL ?onglet= migrées sans perdre paramètres ni ancre`
- Résultat attendu : Migration projets/profil/classe/projets-classe/abonnement+plan, ancre préservée, inconnu vers vue-ensemble, hors dashboard inchangé.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
