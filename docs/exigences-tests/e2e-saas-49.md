---
id: "E2E-SAAS-49"
titre: "Exigence de test — chaque onglet du dashboard est une page distincte, refresh et avant/arrière"
type: specification
statut: implémenté
mise_a_jour: "2026-12-19"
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
- Résultat attendu : 10 onglets propriétaire : lien, URL, titre, aria-current, refresh même onglet, avant/arrière, anciennes URL migrées.

## Contraintes et limites

Comptes de démonstration locaux uniquement, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter la suite du fichier associé, puis les suites complètes et la
CI de la PR #112.

## Références

[SPEC-89](../specifications/89-navigation-dashboard-pages-onglets-connexion-connecte.md) ·
[Index des exigences](README.md)
