---
id: SPEC-14
titre: "SPEC-14 — Chargement des six exemples"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# SPEC-14 — Chargement des six exemples

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le menu « Exemples » propose Blink, Gradateur Potentiomètre, Animation Matrice LED 8×8, Servomoteur & Position Moniteur Série & Compteur et Hello World (Écran LCD). Sélectionner un exemple arrête la simulation, remplace tous les blocs et affiche une notification. Le menu s'ouvre exclusivement par un clic sur le bouton « Exemples » et reste ouvert au déplacement du pointeur, au survol ou aux clics internes (y compris sur le bouton d'ouverture). Il se ferme uniquement lors d'un clic en dehors du menu ou après la sélection d'un exemple. Les gestionnaires globaux sont désabonnés lorsque le composant est démonté.

### Données et règles métier

Les fixtures sont recréées à chaque chargement par `createExample()`. Les identifiants internes des exemples sont fixes dans chaque fixture ; les enfants portent le `parentId` de leur conteneur. L’exemple « buzzer » est libellé « Servomoteur & Position ». L’exemple « Hello World (Écran LCD) » initialise le LCD 16 × 2 sur I²C (adresse 0x27), positionne le curseur en colonne 0, ligne 0 puis écrit « Hello World » une fois dans `setup()` ; `loop()` reste vide.

### Erreurs et cas limites

Le chargement remplace sans confirmation les modifications en cours ; pas de fonction d’annulation ni de sauvegarde automatique.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester le chargement du Blink, l’exemple LCD, la reconstruction de l’arbre et l’affichage LCD (`workspace.test.ts`, `components.test.ts`, `lcdHelloWorldExample.spec.ts`).

## Références

[examples.ts](../../shared/data/examples.ts) · [AppHeader.vue](../../app/components/AppHeader.vue) · [workspace.ts](../../app/stores/workspace.ts)
