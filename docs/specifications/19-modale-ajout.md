---
id: SPEC-19
titre: "SPEC-19 — Dialogue d’ajout d’instruction interne"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-19 — Dialogue d’ajout d’instruction interne

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Dans Setup/Loop, le bouton « Ajouter une instruction à l’intérieur » ouvre la modale en stockant l’identifiant parent dans `ui.childModalParent`. Choisir une option ajoute le bloc au conteneur ; Fermer, Annuler et clic hors modale l’annulent.

### Données et règles métier

Les options disponibles sont `pin_mode`, `digital_write`, `analog_write`, `matrix_draw`, `delay`, `serial_begin`, `serial_print` et `servo_write`. À l’ajout, la modale ferme (`childModalParent = null`).

### Erreurs et cas limites

La liste n’inclut pas `matrix_custom`, ni Setup ou Loop. Une cible invalide n’ajoute pas de bloc. Aucun focus trap dédié n’est présent.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester l’ouverture depuis un conteneur (`components.test.ts`) et une sélection qui modifie les enfants.

## Références

[AddChildModal.vue](../../app/components/AddChildModal.vue) · [WorkspaceBlock.vue](../../app/components/WorkspaceBlock.vue) · [blocks.ts](../../shared/data/blocks.ts)
