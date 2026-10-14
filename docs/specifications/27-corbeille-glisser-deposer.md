---
id: "SPEC-27"
titre: "Corbeille contextuelle lors du déplacement de blocs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Corbeille contextuelle lors du déplacement de blocs

## Contexte

L'éditeur possède un bouton « Effacer » dans l'en-tête qui supprime tout l'espace de travail. Supprimer un bloc isolé par un glisser-déposer nécessite une cible distincte pour éviter les erreurs.

## Objectifs

Permettre la suppression ciblée d'un bloc existant avec la souris ou un geste tactile armé, sans modifier le comportement du bouton d'effacement complet ni le design principal.

## Description

### Comportement

- Au début du déplacement d'un **bloc existant**, rapprocher le pointeur du bouton corbeille d'en-tête fait apparaître la zone « Déposer pour supprimer ».
- La zone reste visible lorsque le pointeur la survole et se masque immédiatement si le pointeur s'éloigne du bouton et de la zone.
- Relâcher dans la zone supprime uniquement le bloc transporté, ainsi que ses descendants selon le modèle arborescent ; relâcher ailleurs conserve le bloc et les règles de déplacement existantes.
- Un bloc en cours **d'ajout depuis la palette** n'active jamais cette zone ; un geste tactile court ou un scroll non plus.
- La même zone traite le HTML5 Drag and Drop à la souris et les Pointer Events tactiles après une seconde d'appui immobile.
- Les couleurs et styles existants restent inchangés ; seule la zone temporaire reprend le langage visuel de l'application.

### Données et règles métier

L'identifiant du bloc déplacé est celui de `workspace.findBlock`; la suppression utilise `workspace.removeBlock` sans vider les autres éléments.

### Erreurs et cas limites

Une cible invalide, l'absence de bloc transporté ou le relâchement hors zone n'entraînent aucune suppression. `dragend`, `pointercancel` et les gestes abandonnés doivent nettoyer les états temporaires.

## Contraintes et limites

Aucune création/suppression de bloc ne peut intervenir sur simple proximité : seul le relâchement **dans** la cible déclenche la suppression.

## Validation

E2E-D16, E2E-D17, E2E-T07, les tests composables `useDragTrash` et `useBlockDnD` ; exécuter `npm run test:unit`, `npm run test:e2e` et `npm run test:requirements:check`.

## Références

[Composable](../../src/composables/useDragTrash.ts) · [En-tête](../../src/components/AppHeader.vue) · [DnD](../../src/composables/useBlockDnD.ts) · [Registre](../exigences-tests/README.md)
