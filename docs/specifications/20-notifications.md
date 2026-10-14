---
id: SPEC-20
titre: "SPEC-20 — Notifications toast"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-20 — Notifications toast

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Des notifications ponctuelles informent du chargement d’exemple, de l’effacement, d’une copie réussie/refusée et des déplacements invalides. Elles apparaissent dans `ToastArea.vue` et peuvent être fermées manuellement.

### Données et règles métier

Le store `ui` crée un ID incrémental avec message et type `success | error | info`. `useToast` planifie `dismiss(id)` au bout de 3000 ms et nettoie ses timers via `onScopeDispose`.

### Erreurs et cas limites

Le texte des notifications n’est pas persisté. La fermeture automatique peut être différée par la planification du navigateur ; `useToast` exige un scope Vue actif pour nettoyer normalement ses timers.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Vérifier l’envoi depuis les actions et l’affichage des trois niveaux dans `ToastArea.vue`.

## Références

[useToast.ts](../../src/composables/useToast.ts) · [ui.ts](../../src/stores/ui.ts) · [ToastArea.vue](../../src/components/ToastArea.vue)
