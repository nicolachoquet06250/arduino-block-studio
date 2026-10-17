---
id: "BLOCK-LCD-PROGRESS"
titre: "Bloc — Barre de progression LCD"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Barre de progression LCD

## Contexte

Référence du bloc Arduino Uno, compatible avec le pilote HD44780/PCF8574 I²C intégré.

## Objectifs

Exposer les modes LCD avancés dans la palette, le C++ compilable et la simulation pédagogique.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Widgets & navigation  
**Identifiant du bloc :** `lcd_progress`

## Description

Dessine une progression par caractères pleins. Le mode valeur/maximum calcule automatiquement la portion remplie.

## Apparence dans la palette de gauche

![Barre de progression LCD — palette gauche](images/lcd_progress-palette.png)

## Modes d'utilisation

### percent (`percent`)

Sélectionner le mode `percent` dans le champ Mode.

![Bloc Barre de progression LCD en mode percent](images/lcd_progress-percent.png)

**Entrées :** mode (select), value (number), maximum (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### ratio (`ratio`)

Sélectionner le mode `ratio` dans le champ Mode.

![Bloc Barre de progression LCD en mode ratio](images/lcd_progress-ratio.png)

**Entrées :** mode (select), value (number), maximum (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### indeterminate (`indeterminate`)

Sélectionner le mode `indeterminate` dans le champ Mode.

![Bloc Barre de progression LCD en mode indeterminate](images/lcd_progress-indeterminate.png)

**Entrées :** mode (select), value (number), maximum (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

### clear (`clear`)

Sélectionner le mode `clear` dans le champ Mode.

![Bloc Barre de progression LCD en mode clear](images/lcd_progress-clear.png)

**Entrées :** mode (select), value (number), maximum (number), width (number).

**Sortie :** Écrit sur le LCD I²C ; aucune valeur retournée.

## Contraintes et limites

L'animation indéterminée est évaluée lorsque ce bloc s'exécute ; utiliser une boucle pour l'actualiser. Le pourcentage est limité de 0 à 100. L'initialisation préalable du bloc `lcd_i2c` est recommandée avant ces commandes.

## Validation

Tests des modes, de la génération C++ et de la simulation ; captures Playwright authentiques de chaque mode.

## Références

- [Pilotage LCD I²C](../lcd-ecriture-et-texte/ecran-lcd-i-c.md)
- [Générateur de commandes avancées](../../../../src/services/lcdAdvanced.ts)
- [Simulation LCD](../../../../src/stores/simulator.ts)
