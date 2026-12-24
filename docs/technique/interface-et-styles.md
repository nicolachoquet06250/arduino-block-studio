---
id: TECH-INTERFACE_ET_STYLES
titre: "Composants, interactions et CSS Modules"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Composants, interactions et CSS Modules

## Contexte

Une interface à trois colonnes reprend les éléments visuels de la maquette historique.

## Objectifs

Documenter le rendu, les styles et la composition des contrôles.

## Description

### Composition de l’écran

`AppHeader.vue` (brand, exemples, simulation, effacement) au-dessus de `BlockPalette.vue` (catégories + palette), `WorkspaceCanvas.vue` (montage récursif) et `RightSidebar.vue` (onglets simulateur/code). `AddChildModal.vue` et `ToastArea.vue` sont montés au niveau racine.

`WorkspaceBlock.vue` se rappelle récursivement dans les conteneurs ; `BlockFields.vue` affiche les contrôles des champs ; `MatrixEditor.vue` affiche 64 pixels interactifs.

### Stratégie CSS

- Chaque SFC possède un `<style module>` ; classes appliquées via `$style`.
- `blockColors.module.css` associe les familles sémantiques `setup`, `loop`, `io`, `delay`, `serial`, `servo`, `matrix` à leur fond/bordure.
- `global.css` contient le reset, les tokens (nombreuses variables `--color-*`), des polices et quelques styles partagés.
- Font Awesome vient de `@fortawesome/fontawesome-free` importé dans `app/app.vue`; Inter/Fira Code sont chargées via Google Fonts dans `global.css`.

La palette gauche est prévue sur 288 px, la sidebar droite sur 384 px dans les styles des composants. Dans l'onglet Simulateur, les trois cartes racines (carte Arduino Uno, composants externes connectés et moniteur série) sont séparées par un `gap` vertical de 12 px directement sur `.tabSim`, sans marges cumulées entre enfants. Les couleurs et espacements sont définis localement plutôt que par Tailwind. L’interface utilise le drag-and-drop natif HTML5 et des attributs `aria-*` sur plusieurs contrôles.

Sur smartphone (largeur de viewport maximale de 600 px), les cartes, champs et expressions de l'éditeur utilisent des espacements compacts dans leurs CSS Modules. Cette règle ne touche pas le rendu tablette ou desktop. Voir [SPEC-51](../specifications/51-blocs-compacts-mobile.md).

## Contraintes et limites

Les tailles desktop et les zones de défilement doivent être évaluées sur petit écran ; aucun système de grille responsive applicative complet n’est établi. Le chargement des polices externes dépend du réseau.

## Validation

[cssModules.test.ts](../../tests/components/cssModules.test.ts) vérifie la présence de modules, les couleurs et certains gaps. Contrôle visuel reproductible par `npm run dev` après installation.

## Références

[Composants](../../app/components/) · [Tokens](../../app/assets/css/global.css) · [Couleurs](../../app/assets/css/blockColors.module.css) · [Captures](../README.md#references-visuelles)
