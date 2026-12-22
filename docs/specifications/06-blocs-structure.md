---
id: SPEC-06
titre: "SPEC-06 — Conteneurs Setup et Loop"
type: specification
statut: implémenté
mise_a_jour: "2026-12-22"
---

# SPEC-06 — Conteneurs Setup et Loop

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

« Initialisation (Setup) » et « Boucle Infinie (Loop) » ont un sommet arrondi et se placent à la racine. Les 13 types de conteneurs ont une forme en C, affichent leurs enfants par rendu récursif et proposent une action d’ajout interne.

Dans le catalogue de 75 blocs, 34 pièces d’expression ont un onglet à gauche, dont cinq opérations arithmétiques. Les 28 autres pièces sont des instructions. Leur tenon de 40 × 10 px correspond à l’encoche de la pièce suivante. Les familles conservent leurs onze couleurs. Un contour en pointillés et le signe ◇ identifient les champs qui acceptent des expressions. Les sélecteurs et les unités restent accessibles dans chaque bloc.

### Données et règles métier

Au sketch, les enfants des Setup racines sont émis dans `setup()`, ceux des Loop racines dans `loop()`. Les blocs racines hors conteneur sont ajoutés implicitement à `loop()`. Le simulateur exécute Setup une fois au démarrage, puis boucle sur les instructions Loop/racines.

### Erreurs et cas limites

Les blocs Setup, Loop et de définition de fonction ne peuvent pas devenir enfants. Les conteneurs de contrôle peuvent être imbriqués selon les règles de `canNest`. Plusieurs conteneurs racines du même type sont agrégés à la génération.

## Contraintes et limites

Quand les champs dépassent la largeur disponible, les lignes se répartissent automatiquement et la pièce s’agrandit.

## Validation

Comparer ordre Blink et émission des fonctions Arduino (`arduinoCode.test.ts`).

## Références

[WorkspaceBlock.vue](../../app/components/WorkspaceBlock.vue) · [BlockFields.vue](../../app/components/BlockFields.vue) · [Couleurs métier](../../app/assets/css/blockColors.module.css) · [workspace.ts](../../app/stores/workspace.ts) · [arduinoCode.ts](../../app/services/arduinoCode.ts) · [useSimulationClock.ts](../../app/composables/useSimulationClock.ts)
