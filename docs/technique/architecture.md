---
id: TECH-ARCHITECTURE
titre: "Architecture applicative"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Architecture applicative

## Contexte

Application monopage entièrement exécutée côté navigateur.

## Objectifs

Identifier les frontières de responsabilités et le flux d’état.

## Description

### Composition

```mermaid
flowchart LR
  User[Interactions utilisateur] --> UI[Composants Vue]
  UI --> C[Composables]
  UI --> S[Stores Pinia]
  C --> S
  S --> D[Données typées]
  S --> Code[Service generateArduinoCode]
  Code --> Out[Sketch Arduino]
  S --> Sim[État simulé]
  UI --> CSS[CSS Modules]
```

`app/app.vue` crée l’application et installe Pinia. `app/pages/editor.vue` organise `AppHeader`, `BlockPalette`, `WorkspaceCanvas`, `RightSidebar`, `AddChildModal` et `ToastArea`. `onMounted` charge Blink seulement si la liste initiale de blocs est vide.

Le store `workspace` possède l’arbre ; `simulator` contient les valeurs visibles ; `ui` contient les sélections, notices et identifiant de parent pour la modale. Les composants lisent les stores et appellent leurs actions. Les composables coordonnent les événements ou les effets de cycle de vie.

Le service `generateArduinoCode(blocks)` est une transformation déterministe des blocs en texte, indépendante du DOM.

## Contraintes et limites

Pas de routeur, de backend, d’API HTTP propre à l’application ni de persistance déclarés dans `package.json` ou `app/`. Le rendu est pensé comme une interface desktop à panneaux fixes.

## Validation

Les tests `components.test.ts`, `workspace.test.ts`, `simulator.test.ts`, `arduinoCode.test.ts` vérifient des aspects de chaque couche. Leurs exécutions ne sont pas attestées dans le dépôt.

## Références

[main.ts](../../app/app.vue) · [App.vue](../../app/pages/editor.vue) · [Stores](../../app/stores/) · [Services](../../app/services/) · [Tests](../../tests/)
