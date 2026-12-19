---
id: "BLOCK-EXTERNAL-INTERRUPT"
titre: "Bloc — Interruption externe"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Interruption externe

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Commandes & événements  
**Identifiant du bloc :** `external_interrupt`

## Description

Active ou arrête le comptage des fronts sur les interruptions matérielles D2/D3.

## Apparence dans la palette de gauche

![Interruption externe — palette gauche](images/external_interrupt-palette.png)

## Modes d'utilisation

### attach (`attach`)

Sélectionner le mode `attach` dans le champ Mode.

![Bloc Interruption externe en mode attach](images/external_interrupt-attach.png)

**Entrées :** mode (select), pin (select), edge (select).

**Sortie :** En mode count : compteur unsigned long réutilisable.

### detach (`detach`)

Sélectionner le mode `detach` dans le champ Mode.

![Bloc Interruption externe en mode detach](images/external_interrupt-detach.png)

**Entrées :** mode (select), pin (select), edge (select).

**Sortie :** En mode count : compteur unsigned long réutilisable.

### count (`count`)

Sélectionner le mode `count` dans le champ Mode.

![Bloc Interruption externe en mode count](images/external_interrupt-count.png)

**Entrées :** mode (select), pin (select), edge (select).

**Sortie :** En mode count : compteur unsigned long réutilisable.

## Contraintes et limites

Les ISR incrémentent uniquement un compteur volatile ; le simulateur compte les changements d'entrée injectés. LOW est un modèle simplifié en simulation.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
