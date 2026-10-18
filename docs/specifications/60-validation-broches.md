---
id: "SPEC-60"
titre: "SPEC-60 — Validation du câblage et des broches Arduino Uno"
type: "specification"
statut: "en cours"
mise_a_jour: "2026-10-18"
---

# Validation du câblage et des broches

## Contexte

La validation des types ne détecte pas les conflits physiques entre périphériques Arduino Uno.

## Objectifs

Examiner statiquement les broches et ressources matérielles, détecter les doublons incompatibles sans signaler de fausses erreurs lors de la réutilisation normale d'une sortie et localiser les blocs responsables.

## Description

Vérification réactive du blueprint incluant les expressions imbriquées, groupes de périphériques, réservations SPI/I²C, timer Servo/PWM et usages de broches analogiques. Affichage des avertissements et erreurs dans l'éditeur ; chaque résultat référence des blocs. Les broches dynamiques ne peuvent pas être résolues statiquement et sont décrites explicitement.

## Contraintes et limites

Analyse fondée sur la cible Arduino Uno R3 uniquement ; elle n'inspecte pas un circuit électrique physique et n'interdit pas la compilation.

## Validation

Tests unitaires de détection et faux positifs, test d'interface, traçabilité et GitHub Actions.

## Références

[Modèle](../technique/modele-donnees.md) · [Blocs](../../src/data/blocks.ts)
