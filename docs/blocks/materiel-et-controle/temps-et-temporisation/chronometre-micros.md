---
id: "BLOCK-TIME-MICROS"
titre: "Bloc — Chronomètre (micros)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Chronomètre (micros)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Temps & temporisation  
**Identifiant du bloc :** `time_micros`

## Description

Fournit le temps en microsecondes depuis le démarrage ou le temps écoulé depuis une référence.

## Apparence dans la palette de gauche

![Chronomètre (micros) — palette gauche](images/time_micros-palette.png)

## Modes d'utilisation

### now (`now`)

Mode `now` du bloc.

![Bloc Chronomètre (micros) en mode now](images/time_micros-now.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | now, elapsed |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `from` (référence en µs, uniquement elapsed). |

**Sortie :** Microsecondes (`unsigned long`).


### elapsed (`elapsed`)

Mode `elapsed` du bloc.

![Bloc Chronomètre (micros) en mode elapsed](images/time_micros-elapsed.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | now, elapsed |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `from` (référence en µs, uniquement elapsed). |

**Sortie :** Microsecondes (`unsigned long`).


## Contraintes et limites

Le compteur revient à zéro après débordement (~70 min) ; la soustraction non signée gère un débordement pour les intervalles adaptés.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
