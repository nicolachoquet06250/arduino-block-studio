---
id: "BLOCK-PULSE-MEASURE"
titre: "Bloc — Mesurer une impulsion"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Mesurer une impulsion

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Capteurs & mesures  
**Identifiant du bloc :** `pulse_measure`

## Description

Mesure la largeur d'une impulsion haute ou basse sur une broche numérique.

## Apparence dans la palette de gauche

![Mesurer une impulsion — palette gauche](images/pulse_measure-palette.png)

## Modes d'utilisation

### HIGH (`HIGH`)

Mode `HIGH` du bloc.

![Bloc Mesurer une impulsion en mode HIGH](images/pulse_measure-HIGH.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | HIGH, LOW |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `pin` (broche numérique), `timeout` (µs). |

**Sortie :** Durée en µs (`unsigned long`), 0 en cas de timeout.


### LOW (`LOW`)

Mode `LOW` du bloc.

![Bloc Mesurer une impulsion en mode LOW](images/pulse_measure-LOW.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | HIGH, LOW |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `pin` (broche numérique), `timeout` (µs). |

**Sortie :** Durée en µs (`unsigned long`), 0 en cas de timeout.


## Contraintes et limites

`pulseIn` est bloquant jusqu'à réception ou timeout. Le simulateur ne crée pas de signaux impulsionnels et renvoie 0.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
