---
id: SPEC-21
titre: "SPEC-21 — Navigation entre simulateur et code"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-21 — Navigation entre simulateur et code

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Deux boutons d’onglet dans `RightSidebar.vue` alternent « Simulateur Arduino » et « Code C++ (.ino) ». Le choix est conservé dans le store `ui.rightTab` (`sim` au démarrage).

### Données et règles métier

La sidebar utilise des classes CSS Modules différentes pour les états actifs et inactifs, y compris un `gap` entre icône et libellé. Le panneau actif est rendu selon la sélection.

### Erreurs et cas limites

Aucun routage URL ou état persistant d’onglet n’est implémenté ; recharger la page revient à l’onglet simulateur.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Inspecter `RightSidebar.vue` ; `cssModules.test.ts` couvre la règle d’espacement des deux onglets.

## Références

[RightSidebar.vue](../../src/components/RightSidebar.vue) · [ui.ts](../../src/stores/ui.ts) · [cssModules.test.ts](../../tests/components/cssModules.test.ts)
