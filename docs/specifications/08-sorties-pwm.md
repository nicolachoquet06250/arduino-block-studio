---
id: SPEC-08
titre: "SPEC-08 — Écriture PWM"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-08 — Écriture PWM

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le bloc `analog_write` permet de choisir une broche (9, 6, 5, 3) et une valeur numérique par défaut 128 (0 à 255).

### Données et règles métier

Le sketch utilise `analogWrite(pin, val)`. Dans le simulateur seule la broche 9 pilote la LED externe avec une intensité bornée à 0..255.

### Erreurs et cas limites

La simulation ne couvre pas les broches PWM 6, 5 et 3 pour un composant visuel. Le générateur ne vérifie pas la compatibilité PWM des cartes physiques.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Valider la présence de `analogWrite` dans le code et vérifier la LED 9 pour différentes valeurs.

## Références

[blocs](../../shared/data/blocks.ts) · [générateur](../../app/services/arduinoCode.ts) · [simulateur](../../app/stores/simulator.ts)
