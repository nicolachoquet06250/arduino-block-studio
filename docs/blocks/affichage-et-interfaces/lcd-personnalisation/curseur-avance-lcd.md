---
id: "BLOCK-LCD-CURSOR"
titre: "Bloc — Curseur avancé LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Curseur avancé LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Personnalisation  
**Identifiant du bloc :** `lcd_cursor`

## Description

Contrôle l'affichage et le clignotement du curseur en envoyant les commandes HD44780 0x0C, 0x0E ou 0x0F.

## Apparence dans la palette de gauche

![Curseur avancé LCD — palette gauche](images/lcd_cursor-palette.png)

## Modes d'utilisation

### show (`show`)

Sélectionner le mode `show` dans le champ Mode.

![Bloc Curseur avancé LCD en mode show](images/lcd_cursor-show.png)

**Entrées :** mode (select).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### hide (`hide`)

Sélectionner le mode `hide` dans le champ Mode.

![Bloc Curseur avancé LCD en mode hide](images/lcd_cursor-hide.png)

**Entrées :** mode (select).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### blink (`blink`)

Sélectionner le mode `blink` dans le champ Mode.

![Bloc Curseur avancé LCD en mode blink](images/lcd_cursor-blink.png)

**Entrées :** mode (select).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### solid (`solid`)

Sélectionner le mode `solid` dans le champ Mode.

![Bloc Curseur avancé LCD en mode solid](images/lcd_cursor-solid.png)

**Entrées :** mode (select).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

Les modes afficher et fixe utilisent tous deux la commande de curseur visible sans clignotement. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](../lcd-ecriture-et-texte/ecran-lcd-i2c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
