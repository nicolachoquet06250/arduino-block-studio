---
id: "BLOCK-LCD-INDICATOR"
titre: "Bloc — Indicateurs d'état LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Indicateurs d'état LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Widgets & navigation  
**Identifiant du bloc :** `lcd_indicator`

## Description

Affiche des indicateurs textuels compacts de batterie, niveau de signal, état logique, alerte ou température à des coordonnées choisies.

## Apparence dans la palette de gauche

![Indicateurs d'état LCD — palette gauche](images/lcd_indicator-palette.png)

## Modes d'utilisation

### battery (`battery`)

Sélectionner le mode `battery` dans le champ Mode.

![Bloc Indicateurs d'état LCD en mode battery](images/lcd_indicator-battery.png)

**Entrées :** mode (select), value (number), row (number), column (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### signal (`signal`)

Sélectionner le mode `signal` dans le champ Mode.

![Bloc Indicateurs d'état LCD en mode signal](images/lcd_indicator-signal.png)

**Entrées :** mode (select), value (number), row (number), column (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### boolean (`boolean`)

Sélectionner le mode `boolean` dans le champ Mode.

![Bloc Indicateurs d'état LCD en mode boolean](images/lcd_indicator-boolean.png)

**Entrées :** mode (select), value (number), row (number), column (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### alert (`alert`)

Sélectionner le mode `alert` dans le champ Mode.

![Bloc Indicateurs d'état LCD en mode alert](images/lcd_indicator-alert.png)

**Entrées :** mode (select), value (number), row (number), column (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### temperature (`temperature`)

Sélectionner le mode `temperature` dans le champ Mode.

![Bloc Indicateurs d'état LCD en mode temperature](images/lcd_indicator-temperature.png)

**Entrées :** mode (select), value (number), row (number), column (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

La batterie et le signal sont exprimés en pourcentage (0–100) et dessinés sur quatre positions ; l'indicateur de température affiche la valeur entière en degrés Celsius. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](../lcd-ecriture-et-texte/ecran-lcd-i-c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
