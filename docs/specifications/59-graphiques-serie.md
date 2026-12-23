---
id: "SPEC-59"
titre: "SPEC-59 — Graphiques série en temps réel"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Graphiques série en temps réel

## Contexte

Le moniteur USB physique reçoit des données, sans courbes ou export de relevés.

## Objectifs

Tracer des mesures numériques issues du moniteur réel et permettre leur export sans ajouter de dépendance graphique.

## Description

L’onglet « Graphique » nécessite une session vérifiée, dès le plan Découverte. En démo, [RightSidebar](../../app/components/RightSidebar.vue) masque les deux onglets série et ramène un onglet matériel actif sur le code. Le tracé des mesures USB et leur export CSV sont indisponibles en démo. Les valeurs du simulateur ne remplacent pas le flux série réel. Voir [ADR-0032](../adr/0032-editeur-demo-deconnecte-droits-plan.md).

Onglet « Graphique » dans le panneau latéral existant, décodage des trames `temp:24.6;hum:59`, choix des canaux, nombre d'échantillons, axes, mise à jour réactive, export CSV local et absence de données explicite.

## Contraintes et limites

Le tracé repose sur les 500 dernières entrées du moniteur. Le simulateur demeure indépendant et les données non numériques sont ignorées. Le délimiteur des couples nom/valeur est `:` ou `=` et les couples peuvent être séparés par `;`, `,` ou tabulation. Les nombres décimaux utilisent un point. Le CSV contient uniquement les valeurs reçues dans cette session navigateur.

## Validation

Vérifier [le mode démo](../../tests/components/editorDemo.test.ts) puis contrôler la présence de l’onglet avec un compte Découverte.

Vitest : parseur, trames in/out, courbes, bornes, CSV et affichage réactif. Voir UNIT-SERIALPLOT-01 à 04 et COMP-SERIALPLOT-01. GitHub Actions et Playwright contrôlés avant fusion.

## Références

[Moniteur USB](58-moniteur-serie-usb.md)
