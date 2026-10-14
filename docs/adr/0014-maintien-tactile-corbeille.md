---
id: "ADR-0014"
titre: "ADR-0014 — Appui long tactile et corbeille partagée"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-10-14"
---

# ADR-0014 — Appui long tactile et corbeille partagée

## Contexte

Le démarrage d'un drag tactile au premier déplacement interrompait le scroll. Les utilisateurs doivent également supprimer un bloc sans déclencher l'effacement global.

## Objectifs

Dissocier défilement et glisser-déposer, et partager une cible de suppression temporaire entre les interactions tactile et souris.

## Description

### Décision constatée

Conserver le DnD HTML5 desktop ; demander un **appui tactile immobile d'une seconde** avant d'activer Pointer Events. Tout mouvement supérieur à 9 px avant le délai est traité comme défilement natif. Les événements `touchmove` ne sont annulés que lorsque le drag est armé. Un composable `useDragTrash` partagé expose la proximité au bouton d'effacement, l'état temporaire de la zone et la suppression conditionnée à la position du relâchement.

### Conséquences

Les interactions restent compatibles avec la palette, le workspace et les drawers ; la corbeille n'apparaît que pendant le déplacement d'un bloc existant et disparaît à la fin du geste ou lorsque le curseur s'éloigne. Tests unitaires des composables et E2E souris/tactile supplémentaires.

### Autres options

Activer le drag au moindre glissement : rejeté car le scroll est involontairement capturé. Remplacer le bouton d'effacement : rejeté car sa fonction existante doit rester intacte.

## Contraintes et limites

Les tests navigateurs utilisent Playwright Chromium (desktop et émulations mobile/tablette) ; la couverture sur appareils physiques reste à confirmer.

## Validation

Exécuter tests des composables, E2E, contrôle d'exigences, typecheck, build et couverture V8 sur la CI.

## Références

[Spécification tactile](../specifications/24-drag-drop-tactile.md) · [Corbeille](../specifications/27-corbeille-glisser-deposer.md) · [Tests](../../tests/)
