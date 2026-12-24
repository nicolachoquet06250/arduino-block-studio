---
id: SPEC-56
titre: "SPEC-56 — Gestion locale des projets"
type: specification
statut: implémenté
mise_a_jour: 2026-10-18
---

# SPEC-56 — Gestion locale des projets

## Contexte

Le workspace était uniquement en mémoire, sans sauvegarde des blueprints.

## Objectifs

Créer, enregistrer, ouvrir, renommer et supprimer plusieurs projets locaux avec export/import JSON et validation.

## Description

Avec un compte, le navigateur conserve les projets via un stockage local versionné. Le blueprint d'un projet comprend l'arbre de blocs et la fonction active. Les projets doivent rester indépendants. Les fichiers importés sont validés avant mutation de l'espace de travail. La bibliothèque locale est limitée à 50 projets et les imports à 2 Mo. La modale « Mes projets », ouverte dans l'en-tête existant, permet la création, l'ouverture, le renommage, la suppression confirmée, l'import et l'export JSON. Chaque modification du workspace est sauvegardée automatiquement. La persistance concerne le blueprint, ses champs et la fonction active ; les commandes Arduino ne sont pas déclenchées par un changement de projet.

## Contraintes et limites

Sans compte, la démo conserve les projets uniquement en mémoire. Elle ne lit ni ne modifie les projets locaux et ne permet pas l’export JSON. Pour un compte connecté, la copie locale reste disponible en cas de perte du réseau. Le navigateur peut refuser les écritures de stockage : l'éditeur affiche alors un message d'erreur. Une bibliothèque locale invalide n'est pas écrasée automatiquement.

## Validation

Tests unitaires dans `tests/unit/projects.test.ts` : sérialisation, validation des données, changements de projets, stockage corrompu et reprise après rechargement. Test de composant `tests/components/projects.test.ts` : ouverture de la modale, création de projet et préservation de l'ordre Simuler/Compiler.

## Références

[Store workspace](../../app/stores/workspace.ts) · [Interface](../../app/pages/editor.vue)
