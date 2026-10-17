---
id: "BLOCK-LCD-MENU"
titre: "Bloc — Menu interactif LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Menu interactif LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Widgets & navigation  
**Identifiant du bloc :** `lcd_menu`

## Description

Définit un menu simple à partir d'entrées séparées par |, navigue entre ses lignes et lit l'indice sélectionné dans une expression.

## Apparence dans la palette de gauche

![Menu interactif LCD — palette gauche](images/lcd_menu-palette.png)

## Modes d'utilisation

### define (`define`)

Sélectionner le mode `define` dans le champ Mode.

![Bloc Menu interactif LCD en mode define](images/lcd_menu-define.png)

**Entrées :** mode (select), entries (text, séparateur |).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### next (`next`)

Sélectionner le mode `next` dans le champ Mode.

![Bloc Menu interactif LCD en mode next](images/lcd_menu-next.png)

**Entrées :** mode (select), entries (text, séparateur |).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### previous (`previous`)

Sélectionner le mode `previous` dans le champ Mode.

![Bloc Menu interactif LCD en mode previous](images/lcd_menu-previous.png)

**Entrées :** mode (select), entries (text, séparateur |).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### select (`select`)

Sélectionner le mode `select` dans le champ Mode.

![Bloc Menu interactif LCD en mode select](images/lcd_menu-select.png)

**Entrées :** mode (select), entries (text, séparateur |).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### selected (`selected`)

Sélectionner le mode `selected` dans le champ Mode.

![Bloc Menu interactif LCD en mode selected](images/lcd_menu-selected.png)

**Entrées :** mode (select), entries (text, séparateur |).

**Sortie :** Indice entier accessible comme expression.

## Contraintes et limites

Un menu global de huit entrées maximum ; les blocs Suivant/Précédent peuvent être commandés par des conditions reliées au joystick ou à l'encodeur. Le mode selected est utilisable comme valeur entière. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](../lcd-ecriture-et-texte/ecran-lcd-i-c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
