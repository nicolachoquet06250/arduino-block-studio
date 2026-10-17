---
id: "BLOCK-LCD-PAGE"
titre: "Bloc — Gestion des pages LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Gestion des pages LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Widgets & navigation  
**Identifiant du bloc :** `lcd_page`

## Description

Gère jusqu'à huit pages d'affichage simples définies par leur texte et pilote la navigation entre elles.

## Apparence dans la palette de gauche

![Gestion des pages LCD — palette gauche](images/lcd_page-palette.png)

## Modes d'utilisation

### define (`define`)

Sélectionner le mode `define` dans le champ Mode.

![Bloc Gestion des pages LCD en mode define](images/lcd_page-define.png)

**Entrées :** mode (select), entries (text, séparateur |), index (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### show (`show`)

Sélectionner le mode `show` dans le champ Mode.

![Bloc Gestion des pages LCD en mode show](images/lcd_page-show.png)

**Entrées :** mode (select), entries (text, séparateur |), index (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### next (`next`)

Sélectionner le mode `next` dans le champ Mode.

![Bloc Gestion des pages LCD en mode next](images/lcd_page-next.png)

**Entrées :** mode (select), entries (text, séparateur |), index (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### previous (`previous`)

Sélectionner le mode `previous` dans le champ Mode.

![Bloc Gestion des pages LCD en mode previous](images/lcd_page-previous.png)

**Entrées :** mode (select), entries (text, séparateur |), index (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### current (`current`)

Sélectionner le mode `current` dans le champ Mode.

![Bloc Gestion des pages LCD en mode current](images/lcd_page-current.png)

**Entrées :** mode (select), entries (text, séparateur |), index (number).

**Sortie :** Indice entier accessible comme expression.

## Contraintes et limites

Une collection globale de huit pages, chaque page représentant une étiquette texte. Le mode current peut être déposé dans un emplacement d'expression de type int. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](../lcd-ecriture-et-texte/ecran-lcd-i2c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
