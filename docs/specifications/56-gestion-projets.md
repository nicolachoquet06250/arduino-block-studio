---
id: SPEC-56
titre: "SPEC-56 — Gestion locale des projets"
type: specification
statut: en cours
mise_a_jour: 2026-10-18
---

# SPEC-56 — Gestion locale des projets

## Contexte

Le workspace était uniquement en mémoire, sans sauvegarde des blueprints.

## Objectifs

Créer, enregistrer, ouvrir, renommer et supprimer plusieurs projets locaux avec export/import JSON et validation.

## Description

Le navigateur conserve les projets via un stockage local versionné. Le blueprint d'un projet comprend l'arbre de blocs et la fonction active. Les projets doivent rester indépendants. Les fichiers importés sont validés avant mutation de l'espace de travail.

## Contraintes et limites

Sans compte ni serveur, le stockage reste propre au navigateur. Aucun téléversement de projet n'est effectué.

## Validation

Tester la sérialisation, la validation des données, les changements de projets, les erreurs de stockage et la reprise après rechargement.

## Références

[Store workspace](../../src/stores/workspace.ts) · [Interface](../../src/App.vue)
