---
id: SPEC-01
titre: "SPEC-01 — Démarrage et interface"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-01 — Démarrage et interface

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

À l’initialisation, `app/app.vue` installe Pinia et charge la feuille globale ainsi que les icônes. `App.vue` affiche le header, la palette, le workspace, la sidebar droite, la modale et les toasts. Au montage, Blink est chargé uniquement si `workspace.blocks.length === 0`.

### Données et règles métier

L’état vit dans trois stores. L’interface est une SPA à trois panneaux et la sélection initiale de sidebar droite est `sim`.

### Erreurs et cas limites

Un rechargement de page crée de nouveaux stores et recharge le programme Blink. Aucun chargement depuis localStorage n’est prévu.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Monter `App.vue` avec un Pinia de test et vérifier l’apparition de Blink (`components.test.ts`).

## Références

[App.vue](../../app/pages/editor.vue) · [main.ts](../../app/app.vue) · [components.test.ts](../../tests/components/components.test.ts)
