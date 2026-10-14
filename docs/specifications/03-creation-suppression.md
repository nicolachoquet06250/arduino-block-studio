---
id: SPEC-03
titre: "SPEC-03 — Création et suppression de blocs"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-03 — Création et suppression de blocs

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Ajouter une carte par clic dans la palette ou par action de la modale ; supprimer un bloc via son bouton. « Effacer » supprime toutes les racines et leurs descendants et arrête la simulation.

### Données et règles métier

`addBlock()` génère un identifiant `b_` UUID ou aléatoire, instancie les champs par défaut, prend une cible optionnelle et un index. `removeBlock()` cherche récursivement et supprime le sous-arbre ; `blockCount` compte les descendants.

### Erreurs et cas limites

L’ajout refuse une destination inexistante et tout conteneur imbriqué. Supprimer un identifiant absent retourne `false`. Les actions ne sont pas annulables.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Vérifier ajout, compte récursif, effacement et suppression (`workspace.test.ts`).

## Références

[workspace.ts](../../src/stores/workspace.ts) · [AppHeader.vue](../../src/components/AppHeader.vue) · [WorkspaceBlock.vue](../../src/components/WorkspaceBlock.vue)
