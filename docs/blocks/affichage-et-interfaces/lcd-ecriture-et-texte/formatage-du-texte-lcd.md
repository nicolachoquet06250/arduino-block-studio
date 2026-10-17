---
id: "BLOCK-LCD-FORMAT"
titre: "Bloc — Formatage du texte LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Formatage du texte LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Écriture & texte  
**Identifiant du bloc :** `lcd_format`

## Description

Aligne, complète ou tronque un texte sur une largeur de 1 à 20 caractères pour faciliter les présentations 16×2 et 20×4.

## Apparence dans la palette de gauche

![Formatage du texte LCD — palette gauche](images/lcd_format-palette.png)

## Modes d'utilisation

### left (`left`)

Sélectionner le mode `left` dans le champ Mode.

![Bloc Formatage du texte LCD en mode left](images/lcd_format-left.png)

**Entrées :** mode (select), text (text), width (number), fill (text).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### center (`center`)

Sélectionner le mode `center` dans le champ Mode.

![Bloc Formatage du texte LCD en mode center](images/lcd_format-center.png)

**Entrées :** mode (select), text (text), width (number), fill (text).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### right (`right`)

Sélectionner le mode `right` dans le champ Mode.

![Bloc Formatage du texte LCD en mode right](images/lcd_format-right.png)

**Entrées :** mode (select), text (text), width (number), fill (text).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### pad (`pad`)

Sélectionner le mode `pad` dans le champ Mode.

![Bloc Formatage du texte LCD en mode pad](images/lcd_format-pad.png)

**Entrées :** mode (select), text (text), width (number), fill (text).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### truncate (`truncate`)

Sélectionner le mode `truncate` dans le champ Mode.

![Bloc Formatage du texte LCD en mode truncate](images/lcd_format-truncate.png)

**Entrées :** mode (select), text (text), width (number), fill (text).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

La largeur est limitée à 20 ; le formatage n'efface pas automatiquement le reste d'une ligne hors de la largeur configurée. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](ecran-lcd-i-c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
