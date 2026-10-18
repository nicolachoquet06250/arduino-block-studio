---
id: "SPEC-59"
titre: "SPEC-59 — Graphiques série en temps réel"
type: "specification"
statut: "en cours"
mise_a_jour: "2026-10-18"
---

# Graphiques série en temps réel

## Contexte

Le moniteur USB physique reçoit des données, sans courbes ou export de relevés.

## Objectifs

Tracer des mesures numériques issues du moniteur réel et permettre leur export sans ajouter de dépendance graphique.

## Description

Onglet « Graphique » dans le panneau latéral existant, décodage des trames `temp:24.6;hum:59`, choix des canaux, nombre d'échantillons, axes, mise à jour réactive, export CSV local et absence de données explicite.

## Contraintes et limites

Le tracé repose sur les 500 dernières entrées du moniteur. Le simulateur demeure indépendant et les données non numériques sont ignorées.

## Validation

Vitest pour le parseur, les valeurs et l'export ; test composant pour l'onglet. GitHub Actions verts avant fusion.

## Références

[Moniteur USB](58-moniteur-serie-usb.md)
