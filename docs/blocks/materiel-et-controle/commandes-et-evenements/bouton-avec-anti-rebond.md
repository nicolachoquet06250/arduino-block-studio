---
id: "BLOCK-BUTTON-DEBOUNCE"
titre: "Bloc — Bouton avec anti-rebond"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Bouton avec anti-rebond

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Commandes & événements  
**Identifiant du bloc :** `button_debounce`

## Description

Stabilise l'état d'un bouton avec `millis()` et détecte les transitions appuyé/relâché.

## Apparence dans la palette de gauche

![Bouton avec anti-rebond — palette gauche](images/button_debounce-palette.png)

## Modes d'utilisation

### state (`state`)

Mode `state` du bloc.

![Bloc Bouton avec anti-rebond en mode state](images/button_debounce-state.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | state, pressed, released |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `pin`, `activeLevel` (HIGH/LOW), `interval` (ms). |

**Sortie :** Booléen (`bool`) ; `pressed` et `released` ne durent qu'une lecture.


### pressed (`pressed`)

Mode `pressed` du bloc.

![Bloc Bouton avec anti-rebond en mode pressed](images/button_debounce-pressed.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | state, pressed, released |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `pin`, `activeLevel` (HIGH/LOW), `interval` (ms). |

**Sortie :** Booléen (`bool`) ; `pressed` et `released` ne durent qu'une lecture.


### released (`released`)

Mode `released` du bloc.

![Bloc Bouton avec anti-rebond en mode released](images/button_debounce-released.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | state, pressed, released |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `pin`, `activeLevel` (HIGH/LOW), `interval` (ms). |

**Sortie :** Booléen (`bool`) ; `pressed` et `released` ne durent qu'une lecture.


## Contraintes et limites

Configurer l'entrée via `pinMode`/`INPUT_PULLUP`. La mise à jour intervient à chaque lecture ; elle doit donc être appelée régulièrement. Un seul état est conservé par broche.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
