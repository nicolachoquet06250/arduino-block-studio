---
id: "BLOCK-LCD-GLYPH"
titre: "Bloc — Caractère personnalisé LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Caractère personnalisé LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Personnalisation  
**Identifiant du bloc :** `lcd_glyph`

## Description

Définit et actualise les huit caractères CGRAM du HD44780 à partir de la grille de pixels, puis affiche un caractère dans la position courante.

## Apparence dans la palette de gauche

![Caractère personnalisé LCD — palette gauche](images/lcd_glyph-palette.png)

## Modes d'utilisation

### define (`define`)

Sélectionner le mode `define` dans le champ Mode.

![Bloc Caractère personnalisé LCD en mode define](images/lcd_glyph-define.png)

**Entrées :** mode (select), slot (number, 0–7), grid (matrice 8×8).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### show (`show`)

Sélectionner le mode `show` dans le champ Mode.

![Bloc Caractère personnalisé LCD en mode show](images/lcd_glyph-show.png)

**Entrées :** mode (select), slot (number, 0–7), grid (matrice 8×8).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### modify (`modify`)

Sélectionner le mode `modify` dans le champ Mode.

![Bloc Caractère personnalisé LCD en mode modify](images/lcd_glyph-modify.png)

**Entrées :** mode (select), slot (number, 0–7), grid (matrice 8×8).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

Le contrôleur possède huit emplacements CGRAM maximum ; seules les cinq colonnes de gauche de la grille 8×8 sont utilisées. Après définir ou modifier, replacer le curseur si nécessaire. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](../lcd-ecriture-et-texte/ecran-lcd-i2c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
