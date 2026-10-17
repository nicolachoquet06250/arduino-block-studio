---
id: "BLOCK-LCD-VALUE"
titre: "Bloc — Valeur dynamique LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Valeur dynamique LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Écriture & texte  
**Identifiant du bloc :** `lcd_value`

## Description

Affiche une valeur de type entier, décimal, booléen, pourcentage ou texte suivi d'une valeur. Les valeurs acceptent les expressions Arduino typées.

## Apparence dans la palette de gauche

![Valeur dynamique LCD — palette gauche](images/lcd_value-palette.png)

## Modes d'utilisation

### integer (`integer`)

Sélectionner le mode `integer` dans le champ Mode.

![Bloc Valeur dynamique LCD en mode integer](images/lcd_value-integer.png)

**Entrées :** mode (select), value (number), label (text), precision (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### decimal (`decimal`)

Sélectionner le mode `decimal` dans le champ Mode.

![Bloc Valeur dynamique LCD en mode decimal](images/lcd_value-decimal.png)

**Entrées :** mode (select), value (number), label (text), precision (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### boolean (`boolean`)

Sélectionner le mode `boolean` dans le champ Mode.

![Bloc Valeur dynamique LCD en mode boolean](images/lcd_value-boolean.png)

**Entrées :** mode (select), value (number), label (text), precision (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### percent (`percent`)

Sélectionner le mode `percent` dans le champ Mode.

![Bloc Valeur dynamique LCD en mode percent](images/lcd_value-percent.png)

**Entrées :** mode (select), value (number), label (text), precision (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### label (`label`)

Sélectionner le mode `label` dans le champ Mode.

![Bloc Valeur dynamique LCD en mode label](images/lcd_value-label.png)

**Entrées :** mode (select), value (number), label (text), precision (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

La conversion décimale est limitée à six décimales. Le rendu booléen écrit VRAI ou FAUX. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](ecran-lcd-i-c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
