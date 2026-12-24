---
id: ADR-0009
titre: "ADR-0009 — État temporaire sans persistance"
type: adr
statut: "remplacé"
mise_a_jour: "2026-12-23"
---

# ADR-0009 — État temporaire sans persistance

## Contexte

L’éditeur initial ne possédait aucune couche de sauvegarde. Cette décision a été remplacée pour les comptes connectés par [SPEC-56](../specifications/56-gestion-projets.md) et [ADR-0030](0030-synchronisation-cloud-local-first.md).

## Objectifs

Conserver la trace du fonctionnement initial et délimiter le cas où l’état reste temporaire.

## Description

Les blocs, onglets, notifications et périphériques résidaient en mémoire dans Pinia. L’éditeur chargeait Blink à l’ouverture si le programme était vide. Un rechargement perdait les modifications et aucune migration de stockage n’était nécessaire.

## Contraintes et limites

Seule la démo conserve les projets en mémoire sans lire ni écrire la bibliothèque locale ([ADR-0032](0032-editeur-demo-deconnecte-droits-plan.md)). Après vérification du compte, le [store des projets](../../app/stores/projects.ts) restaure la bibliothèque et distingue les projets locaux des copies synchronisées.

## Validation

Modifier un projet de démonstration et recharger la page. Vérifier que les modifications disparaissent et que la reconnexion retrouve les projets enregistrés auparavant.

## Références

[Éditeur](../../app/pages/editor.vue) · [Store](../../app/stores/workspace.ts)
