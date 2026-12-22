---
id: "SPEC-65"
titre: "Navigation du header responsive"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Navigation du header responsive

## Contexte

Le header d'ArduinoBlock Studio présente trop d'actions secondaires juxtaposées, particulièrement sur mobile.

## Objectifs

Regrouper les outils sans déplacer les actions principales et sans modifier les composants de l'espace de travail.

## Description

### Comportement

- Sur desktop, **Projet** contient le gestionnaire **Projets** et un sous-menu **Exemples** présentant les exemples existants ; **Outils** regroupe **Bibliothèques** et **Débogage** ; **Documentation** demeure un accès direct.
- **Simuler / Arrêter**, **Compiler**, **Arduino USB** et **Effacer** restent accessibles directement depuis le header, dans leur ordre original. Le bouton USB garde son libellé sur une ligne desktop.
- Sur téléphone et tablette, ces actions principales restent visibles (icônes seules) et un menu hamburger se trouve **après le bouton corbeille**. Les catégories **Projet** et **Outils**, leurs actions, et **Documentation** sont présentées dans ce menu.
- Toujours sur téléphone et tablette, les boutons **Annuler**, **Rétablir** et **Historique** quittent la barre d'onglets des fonctions pour se placer **entre Blocs et Simulateur**. Ils continuent d'utiliser le store partagé d'historique et le même panneau chronologique. Sur desktop, ces trois boutons restent à leur place actuelle.
- Seul **Exemples** ouvre un véritable sous-menu et porte un chevron ; les actions ouvrant un dialogue ou un panneau n'en portent pas. La documentation peut porter une icône indiquant un lien externe.
- Un clic hors du menu, la touche Échap et la sélection d'une action ferment les menus ; les contrôles exposent leur état accessible.
- Au-delà de 1 330 px, le nom du projet actif et la carte apparaissent à côté de la marque. La barre de mode permet d’alterner entre les blocs et le câblage.
- Les icônes existantes de Font Awesome, le véritable composant `BrandMark`, les tokens de couleur, la police Inter, la hauteur du header et la zone temporaire de suppression sont préservés.

### Erreurs et cas limites

- Le menu ne doit provoquer ni scroll horizontal ni interception permanente du contenu de l'éditeur.
- Les états de simulation, compilation et connexion USB doivent conserver leurs retours visuels et leurs actions.

## Contraintes et limites

Le header est modifié dans `app/components/AppHeader.vue`. Le déplacement mobile des contrôles d'historique requiert `app/pages/editor.vue`, `app/components/WorkspaceCanvas.vue` et `app/stores/ui.ts`.

## Validation

Tests composants et Playwright desktop/mobile/tablette ; commandes GitHub Actions `test:requirements:check`, `typecheck`, `test:components`, `test:coverage`, `build` et E2E.

## Références

[`AppHeader.vue`](../../app/components/AppHeader.vue) · [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
