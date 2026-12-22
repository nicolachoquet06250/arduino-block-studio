---
id: "E2E-SAAS-50"
titre: "Exigence de test — connexion et inscription déjà connecté redirigent selon l’arrivée"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
---

# Exigence de test — connexion et inscription déjà connecté redirigent selon l’arrivée

## Contexte

Demandes Nicolas du 2026-12-19 : chaque onglet du dashboard est une
page distincte pour retomber dessus au rafraîchissement, et la page de
connexion déjà connecté redirige vers la home si le site vient d'être
ouvert, sinon vers la page de destination de l'utilisateur
([SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md)).

## Objectifs

Valider : connexion et inscription déjà connecté redirigent selon l’arrivée.

## Description

La redirection vers Mes projets cible le titre exact pour le distinguer de la sous-section mobile « Tous mes projets ».

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-50: connexion et inscription déjà connecté redirigent selon l’arrivée`
- Résultat attendu : Direct vers home, interne vers page précédente, destination respectée et migrée, externe rejetée.
- La redirection vers les factures affiche le titre exact « Factures ».

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
