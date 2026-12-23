---
id: "COMP-SAAS-DASH-07"
titre: "Exigence de test — aperçu fidèle et isolé des fonctions du projet"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# Exigence de test — aperçu fidèle et isolé des fonctions du projet

## Contexte

La liste des projets affiche les blocs de chaque programme en lecture seule.

## Objectifs

Vérifier le comportement décrit par le cas de test associé.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasDashboardCorrections.test.ts`](../../tests/components/saasDashboardCorrections.test.ts)
- Nom / identification : `COMP-SAAS-DASH-07: aperçu fidèle et isolé des fonctions du projet`
- Résultat attendu : Les six appels imbriqués résolvent le nom local de la fonction et laissent le programme actif intact. Une entrée invalide ne produit aucun bloc. La liste accessible conserve les appels imbriqués et décrit une expression avec son unité et son état désactivé, sans commandes interactives.

## Contraintes et limites

Mode dev documenté pour les parcours serveur, aucune donnée réelle.
Jamais de cartes imbriquées.

## Validation

Exécuter les tests du fichier associé (`npm run test:unit` ou
`npm run test:components`).

## Références

[SPEC-75](../specifications/75-dashboard-client.md) · [Index des exigences](README.md)
