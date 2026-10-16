---
id: SPEC-14
titre: "SPEC-14 — Chargement des cinq exemples"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-14 — Chargement des cinq exemples

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le menu « Exemples » propose Blink, Gradateur Potentiomètre, Animation Matrice LED 8×8, Servomoteur & Position et Moniteur Série & Compteur. Sélectionner un exemple arrête la simulation, remplace tous les blocs et affiche une notification. Le menu s'ouvre exclusivement par un clic sur le bouton « Exemples » et reste ouvert au déplacement du pointeur, au survol ou aux clics internes (y compris sur le bouton d'ouverture). Il se ferme uniquement lors d'un clic en dehors du menu ou après la sélection d'un exemple. Les gestionnaires globaux sont désabonnés lorsque le composant est démonté.

### Données et règles métier

Les fixtures sont recréées à chaque chargement par `createExample()`. Les identifiants internes des exemples sont fixes dans chaque fixture ; les enfants portent le `parentId` de leur conteneur. L’exemple « buzzer » est libellé « Servomoteur & Position ».

### Erreurs et cas limites

Le chargement remplace sans confirmation les modifications en cours ; pas de fonction d’annulation ni de sauvegarde automatique.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester le chargement du Blink et la reconstruction de l’arbre (`workspace.test.ts`, `components.test.ts`).

## Références

[examples.ts](../../src/data/examples.ts) · [AppHeader.vue](../../src/components/AppHeader.vue) · [workspace.ts](../../src/stores/workspace.ts)
