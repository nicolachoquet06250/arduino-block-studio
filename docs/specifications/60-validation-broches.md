---
id: "SPEC-60"
titre: "SPEC-60 — Validation du câblage et des broches Arduino Uno"
type: "specification"
statut: "implémenté"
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

Analyse fondée sur la cible Arduino Uno R3 uniquement ; elle n'inspecte pas un circuit électrique physique et n'interdit pas la compilation. Les conflits identifiés ne prouvent pas une panne matérielle et les broches dynamiques ne sont pas vérifiables avant exécution. Plusieurs commandes contrôlant le même périphérique ne sont pas considérées comme un conflit.

## Validation

Tests unitaires des faux positifs et conflits GPIO, SPI, I²C, Timer1, signaux courts et expressions imbriquées ; test composant du bouton de la zone de montage et de la navigation vers les blocs. Chaque scénario est documenté sous UNIT-PINS-01 à 07 et COMP-PINS-01 ; GitHub Actions et E2E doivent être verts avant fusion.

## Références

[Modèle](../technique/modele-donnees.md) · [Blocs](../../shared/data/blocks.ts)
