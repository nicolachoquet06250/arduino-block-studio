---
id: "BLOCK-SWITCH-CONTROL"
titre: "Bloc — Sélection multiple (switch)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Sélection multiple (switch)

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Programmation & logique  
**Catégorie :** Conditions  
**Identifiant du bloc :** `switch_control`

## Description

Sélectionne une branche case/default selon la valeur d'une expression.

## Apparence dans la palette de gauche

![Sélection multiple (switch) — palette gauche](images/switch_control-palette.png)

## Modes d'utilisation

### standard (`standard`)

Mode unique, sans sélecteur.

![Bloc Sélection multiple (switch) en mode standard](images/switch_control-standard.png)

**Entrées :** value (number).

**Sortie :** Conteneur ; aucune valeur retournée. Placer les cas à l'intérieur.

Le conteneur Switch accepte exclusivement les blocs Cas/Défaut. Les autres blocs sont rejetés lors du glisser-déposer souris ou tactile et dans la modale d'ajout ; ils doivent être imbriqués dans un cas.

## Contraintes et limites

Les cas sont des entiers constants ; les doublons sont ignorés. Un break automatique termine chaque branche.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
